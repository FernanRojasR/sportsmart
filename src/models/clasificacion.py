"""Clasificación del abandono: ¿qué compradores activos dejarán de comprar en los próximos 180 días?

Entrena con data/processed/abandono_dataset.csv (corte 2026-04-04, etiqueta observada hasta el 2026-09-30),
compara modelos con validación cruzada, explica con SHAP y puntúa a los compradores activos al cierre.
Salidas: reports/clasificacion.json, reports/modelos/abandono_xgb.json, reports/modelos/abandono_meta.json
y reports/app/riesgo_clientes.csv.  Uso:  python -m src.models.clasificacion
"""
import json
import warnings

import numpy as np
import pandas as pd
from imblearn.over_sampling import SMOTE
from imblearn.pipeline import Pipeline
from sklearn.base import clone
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, average_precision_score, confusion_matrix, f1_score, precision_recall_curve,
                             precision_score, recall_score, roc_auc_score, roc_curve)
from sklearn.model_selection import GridSearchCV, StratifiedKFold
from sklearn.naive_bayes import GaussianNB
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from xgboost import XGBClassifier

from src.config import PROCESSED, REPORTS, SEED
from src.explainability.shap_xgb import Explicador
from src.features.seleccion import separar

META_AUC = 0.75
TOLERANCIA_DESPLIEGUE = 0.01
UMBRAL_MEDIO, UMBRAL_ALTO = 0.30, 0.60
DIAS_ACTIVO = 180
VERSION = "1.0"
APP = REPORTS / "app"
MODELOS = REPORTS / "modelos"
VARIABLES_RESPALDO = ["recencia", "antiguedad", "frecuencia_180d", "intervalo_medio", "ticket_max", "ticket_medio", "longitud", "dias_entrega_medio", "n_subcategorias",
                      "edad", "pct_con_campania", "campanias_recibidas", "tasa_apertura", "puntuacion_media", "pct_retraso", "devoluciones", "tasa_clic"]


def variables() -> list[str]:
    """Las 17 variables elegidas por importancia en src/features/seleccion.py."""
    ruta = REPORTS / "caracteristicas.json"
    if ruta.exists():
        return json.loads(ruta.read_text(encoding="utf-8"))["importancia"]["seleccionadas"]
    return VARIABLES_RESPALDO


def catalogo() -> dict:
    """(pipeline, rejilla). Los árboles no necesitan escalamiento; SMOTE se aplica solo dentro de cada pliegue."""
    imp = ("imp", SimpleImputer(strategy="median"))
    xgb = XGBClassifier(n_estimators=300, subsample=.8, colsample_bytree=.8, random_state=SEED, n_jobs=1, verbosity=0, eval_metric="logloss")
    rf = RandomForestClassifier(400, random_state=SEED, n_jobs=1)
    lr = LogisticRegression(max_iter=3000)
    return {
        "Regresión logística": (Pipeline([imp, ("esc", StandardScaler()), ("m", lr)]), {"m__C": [.1, 1, 10]}),
        "Naive Bayes": (Pipeline([imp, ("esc", StandardScaler()), ("m", GaussianNB())]), {}),
        "SVM": (Pipeline([imp, ("esc", StandardScaler()), ("m", SVC(probability=True, random_state=SEED))]), {"m__C": [.5, 1, 2]}),
        "Random Forest": (Pipeline([imp, ("m", rf)]), {"m__min_samples_leaf": [3, 10], "m__max_depth": [6, None]}),
        "XGBoost": (Pipeline([imp, ("m", xgb)]), {"m__max_depth": [2, 3, 4], "m__learning_rate": [.03, .08]}),
        "Regresión logística + SMOTE": (Pipeline([imp, ("esc", StandardScaler()), ("bal", SMOTE(random_state=SEED)), ("m", lr)]), {"m__C": [.1, 1, 10]}),
        "Random Forest + SMOTE": (Pipeline([imp, ("bal", SMOTE(random_state=SEED)), ("m", rf)]), {"m__min_samples_leaf": [3, 10], "m__max_depth": [6, None]}),
        "XGBoost + SMOTE": (Pipeline([imp, ("bal", SMOTE(random_state=SEED)), ("m", xgb)]), {"m__max_depth": [2, 3, 4], "m__learning_rate": [.03, .08]}),
    }


def metricas(y, p, umbral: float = .5) -> dict:
    y, p = np.asarray(y), np.asarray(p); c = p >= umbral
    return {"auc": round(float(roc_auc_score(y, p)), 3), "pr_auc": round(float(average_precision_score(y, p)), 3), "recall": round(float(recall_score(y, c)), 3),
            "precision": round(float(precision_score(y, c, zero_division=0)), 3), "f1": round(float(f1_score(y, c)), 3), "exactitud": round(float(accuracy_score(y, c)), 3)}


def comparar(x_tr, y_tr, x_te, y_te) -> tuple[dict, dict]:
    cv = StratifiedKFold(5, shuffle=True, random_state=SEED); res, ajustados = {}, {}
    for nombre, (pipe, rejilla) in catalogo().items():
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            g = GridSearchCV(pipe, rejilla, scoring="roc_auc", cv=cv, n_jobs=-1).fit(x_tr, y_tr)
        p = g.best_estimator_.predict_proba(x_te)[:, 1]
        res[nombre] = {"auc_validacion": round(float(g.best_score_), 3), **metricas(y_te, p), "parametros": {k.replace("m__", ""): v for k, v in g.best_params_.items()}}
        ajustados[nombre] = g.best_estimator_
        print(f"{nombre:30s} AUC val {res[nombre]['auc_validacion']:.3f} · prueba {res[nombre]['auc']:.3f} · recall {res[nombre]['recall']:.3f}")
    return res, ajustados


def referencia(x_te, y_te) -> dict:
    """Regla simple: a más días sin comprar, más riesgo (la recencia usada como puntaje)."""
    return metricas(y_te, x_te.recencia.rank(pct=True).to_numpy())


def curvas(y, p, puntos: int = 60) -> dict:
    fpr, tpr, _ = roc_curve(y, p); pr, rc, _ = precision_recall_curve(y, p)
    def reducir(a, b):
        i = np.unique(np.linspace(0, len(a) - 1, min(puntos, len(a))).astype(int)); return [round(float(v), 3) for v in a[i]], [round(float(v), 3) for v in b[i]]
    f, t = reducir(fpr, tpr); r, pp = reducir(rc[::-1], pr[::-1])
    return {"roc": {"fpr": f, "tpr": t}, "pr": {"recall": r, "precision": pp}}


def umbrales(y, p) -> list[dict]:
    """Cómo cambian recall y precisión al mover el umbral: la página de riesgo lo usa para el control deslizante."""
    return [{"umbral": round(u, 2), **{k: v for k, v in metricas(y, p, u).items() if k in ("recall", "precision", "f1")}, "marcados_pct": round(100 * float((p >= u).mean()), 1)} for u in np.arange(.1, .91, .05)]


def nivel(p: float) -> str:
    return "Alto" if p >= UMBRAL_ALTO else "Medio" if p >= UMBRAL_MEDIO else "Bajo"


def activos_al_cierre() -> pd.DataFrame:
    v = pd.read_csv(PROCESSED / "clientes_variables.csv")
    v = v[v.recencia <= DIAS_ACTIVO].copy()
    v["edad"] = v.edad.mask(v.edad_faltante.astype(bool))
    return v


def entrenar_final(ab: pd.DataFrame, cols: list[str], parametros: dict) -> tuple[XGBClassifier, pd.Series]:
    """Reentrena con todos los compradores etiquetados; las medianas se guardan para imputar en la API."""
    x, y = ab[cols], ab.abandona
    medianas = x.median()
    m = XGBClassifier(n_estimators=300, subsample=.8, colsample_bytree=.8, random_state=SEED, n_jobs=1, verbosity=0, eval_metric="logloss", **parametros)
    return m.fit(x.fillna(medianas), y), medianas


def main() -> dict:
    ab = pd.read_csv(PROCESSED / "abandono_dataset.csv")
    cols = variables()
    xtr0, xte0, ytr, yte = separar(ab)
    xtr, xte = xtr0[cols], xte0[cols]
    res, ajustados = comparar(xtr, ytr, xte, yte)
    elegido = max(res, key=lambda k: res[k]["auc_validacion"])
    # Regla de despliegue: si XGBoost queda a menos de TOLERANCIA del mejor AUC de validación, se despliega XGBoost,
    # porque permite explicaciones SHAP exactas en la API. Si no, el despliegue debe revisarse manualmente.
    diferencia = res[elegido]["auc_validacion"] - res["XGBoost"]["auc_validacion"]
    if diferencia > TOLERANCIA_DESPLIEGUE:
        raise RuntimeError(f"XGBoost queda {diferencia:.3f} de AUC por debajo de {elegido}: revisar el modelo desplegado")
    desplegado = "XGBoost"
    p_te = ajustados[desplegado].predict_proba(xte)[:, 1]
    m_eval = ajustados[desplegado]

    ab_x = ab.copy(); ab_x["edad"] = ab_x.edad.mask(ab_x.edad_faltante.astype(bool))
    parametros = {k: v for k, v in res[desplegado]["parametros"].items()}
    modelo, medianas = entrenar_final(ab_x, cols, parametros)
    exp = Explicador(modelo.get_booster(), cols, medianas.to_dict(), ab_x[cols].std().to_dict())

    # Explicación global sobre prueba, con el modelo evaluado (no el reentrenado con prueba incluida)
    exp_eval = Explicador(m_eval.named_steps["m"].get_booster(), cols, xtr.median().to_dict(), xtr.std().to_dict())
    contrib_te = exp_eval.contribuciones(xte)
    imp_global = contrib_te.abs().mean().sort_values(ascending=False)
    rng = np.random.default_rng(SEED); muestra = rng.choice(len(xte), min(300, len(xte)), replace=False)
    top = list(imp_global.index[:8])
    beeswarm = {c: {"shap": [round(float(v), 4) for v in contrib_te[c].to_numpy()[muestra]],
                    "valor": [None if pd.isna(v) else round(float(v), 4) for v in xte[c].to_numpy()[muestra]]} for c in top}

    act = activos_al_cierre()
    p_act = exp.probabilidad(act[cols])
    c_act = exp.contribuciones(act[cols])
    pp_act = exp.a_puntos(c_act, p_act)
    motivo = pp_act.idxmax(axis=1).where(pp_act.max(axis=1) > 0)
    riesgo = pd.DataFrame({"cliente_id": act.cliente_id.to_numpy(), "probabilidad": np.round(p_act, 4), "nivel": [nivel(p) for p in p_act], "motivo_principal": motivo.to_numpy(),
                           "motivo_pp": np.round(pp_act.max(axis=1).to_numpy(), 1)})
    APP.mkdir(parents=True, exist_ok=True); MODELOS.mkdir(parents=True, exist_ok=True)
    riesgo.to_csv(APP / "riesgo_clientes.csv", index=False)
    act[["cliente_id"] + cols].round(4).to_csv(APP / "riesgo_variables.csv", index=False)
    modelo.get_booster().save_model(str(MODELOS / "abandono_xgb.json"))

    niveles = riesgo.nivel.value_counts()
    cm = confusion_matrix(yte, p_te >= .5)
    salida = {
        "datos": {"entrenamiento": len(xtr), "prueba": len(xte), "tasa_abandono_pct": round(100 * float(ab.abandona.mean()), 1), "variables": cols, "corte": "2026-04-04", "ventana_dias": 180},
        "modelos": res, "referencia": {"nombre": "Días sin comprar como puntaje", **referencia(xte, yte)},
        "mejor_validacion": elegido, "desplegado": desplegado, "tolerancia_despliegue": TOLERANCIA_DESPLIEGUE, "diferencia_validacion": round(float(diferencia), 3), "meta_auc": META_AUC, "cumple_meta": res[desplegado]["auc"] > META_AUC,
        "prueba": {"matriz_confusion": {"vp": int(cm[1, 1]), "fn": int(cm[1, 0]), "fp": int(cm[0, 1]), "vn": int(cm[0, 0])}, **curvas(yte, p_te), "umbrales": umbrales(yte, p_te),
                   "histograma": np.histogram(p_te, bins=20, range=(0, 1))[0].tolist()},
        "explicabilidad": {"base_probabilidad": round(float(exp.base_probabilidad), 4), "importancia_global": {k: round(float(v), 4) for k, v in imp_global.items()}, "beeswarm": beeswarm,
                           "importancia_nativa": {k: round(float(v), 4) for k, v in sorted(zip(cols, m_eval.named_steps["m"].feature_importances_), key=lambda kv: -kv[1])}},
        "puntuacion": {"fecha": "2026-09-30", "clientes": len(riesgo), "alto": int(niveles.get("Alto", 0)), "medio": int(niveles.get("Medio", 0)), "bajo": int(niveles.get("Bajo", 0)),
                       "umbral_medio": UMBRAL_MEDIO, "umbral_alto": UMBRAL_ALTO, "histograma": np.histogram(p_act, bins=20, range=(0, 1))[0].tolist(),
                       "motivos": riesgo[riesgo.nivel == "Alto"].motivo_principal.value_counts().head(8).to_dict()},
        "version": VERSION,
    }
    meta = {"version": VERSION, "variables": cols, "medianas": exp.medianas, "desviaciones": exp.desviaciones, "base_margen": float(exp.base_margen),
            "umbral_medio": UMBRAL_MEDIO, "umbral_alto": UMBRAL_ALTO, "parametros": parametros, "auc_prueba": res[desplegado]["auc"], "entrenado": "2026-09-30"}
    (MODELOS / "abandono_meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    (REPORTS / "clasificacion.json").write_text(json.dumps(salida, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Elegido por validación: {elegido} · desplegado: {desplegado} (AUC prueba {res[desplegado]['auc']}) · activos puntuados: {len(riesgo)} · alto: {salida['puntuacion']['alto']}")
    return salida


if __name__ == "__main__":
    main()
