"""Monitoreo del modelo de abandono y registro de versiones de todos los modelos.

- Data drift: PSI de cada variable entre los datos de entrenamiento (corte 2026-04-04) y los compradores
  activos al cierre (2026-09-30), con cortes por deciles de entrenamiento.
- Drift de predicción: PSI de la probabilidad estimada.
- Desempeño en el tiempo: AUC del modelo desplegado en cortes mensuales anteriores con etiqueta ya observada.
- Registro de versiones: modelo, versión, fecha, huella de los datos y métrica principal.
Salidas: reports/monitoreo.json y reports/modelos/registro.json.  Uso:  python -m src.monitoring.drift
"""
import hashlib
import json

import numpy as np
import pandas as pd
import xgboost as xgb
from sklearn.metrics import roc_auc_score

from src.config import PROCESSED, REPORTS
from src.explainability.shap_xgb import Explicador
from src.features.variables import CORTE_FINAL, DIAS_ABANDONO, cargar_procesados, variables_cliente

PSI_VIGILAR, PSI_REENTRENAR = 0.10, 0.25
AUC_REENTRENAR = 0.70
CORTE_ENTRENAMIENTO = (CORTE_FINAL - pd.Timedelta(days=DIAS_ABANDONO)).replace(day=1)  # mismo mes que los datos de entrenamiento
VARIABLES_CLAVE = 5
CORTES = pd.date_range("2025-01-01", CORTE_FINAL - pd.Timedelta(days=DIAS_ABANDONO), freq="MS")


def psi(referencia: pd.Series, actual: pd.Series, bins: int = 10) -> float:
    r, a = referencia.dropna().to_numpy(float), actual.dropna().to_numpy(float)
    bordes = np.unique(np.quantile(r, np.linspace(0, 1, bins + 1)))
    if len(bordes) < 3:  # variable casi constante: se compara por valores
        valores = np.union1d(np.unique(r), np.unique(a))
        pr = np.array([(r == v).mean() for v in valores]); pa = np.array([(a == v).mean() for v in valores])
    else:
        bordes[0], bordes[-1] = -np.inf, np.inf
        pr = np.histogram(r, bordes)[0] / len(r); pa = np.histogram(a, bordes)[0] / len(a)
    pr, pa = np.clip(pr, 1e-4, None), np.clip(pa, 1e-4, None)
    return float(np.sum((pa - pr) * np.log(pa / pr)))


def estado(valor: float) -> str:
    return "Reentrenar" if valor > PSI_REENTRENAR else "Vigilar" if valor > PSI_VIGILAR else "Estable"


def importantes(meta: dict) -> list[str]:
    imp = json.loads((REPORTS / "clasificacion.json").read_text(encoding="utf-8"))["explicabilidad"]["importancia_global"]
    return list(imp)[:VARIABLES_CLAVE]


def decidir(variables: list[dict], psi_pred: float, auc: float, clave: list[str]) -> tuple[str, str]:
    """Reentrenar si cae el desempeño, si cambia la distribución de las predicciones o si deriva una de las variables más influyentes."""
    fuertes = [v["variable"] for v in variables if v["psi"] > PSI_REENTRENAR]
    if auc < AUC_REENTRENAR:
        return "Reentrenar", f"El AUC bajó a {auc:.3f}, por debajo de {AUC_REENTRENAR}"
    if psi_pred > PSI_REENTRENAR:
        return "Reentrenar", "Cambió la distribución de las probabilidades estimadas"
    if set(fuertes) & set(clave):
        return "Reentrenar", "Derivó una de las variables más influyentes: " + ", ".join(sorted(set(fuertes) & set(clave)))
    vigilar = [v["variable"] for v in variables if v["psi"] > PSI_VIGILAR]
    if vigilar:
        return "Vigilar", "Cambiaron variables de menor influencia (" + ", ".join(vigilar) + "); las predicciones y el AUC se mantienen"
    return "Estable", "Sin cambios relevantes en datos ni desempeño"


def huella(ruta) -> str:
    h = hashlib.sha256()
    with open(ruta, "rb") as f:
        for bloque in iter(lambda: f.read(1 << 20), b""):
            h.update(bloque)
    return h.hexdigest()[:12]


def cargar_explicador() -> tuple[Explicador, dict]:
    meta = json.loads((REPORTS / "modelos" / "abandono_meta.json").read_text(encoding="utf-8"))
    b = xgb.Booster(); b.load_model(str(REPORTS / "modelos" / "abandono_xgb.json"))
    return Explicador(b, meta["variables"], meta["medianas"], meta["desviaciones"]), meta


def desempeno_temporal(exp: Explicador, t: dict) -> list[dict]:
    ped = t["pedidos_integrados"]; ped = ped[ped.pedido_valido]
    r = []
    for corte in CORTES:
        x = variables_cliente(t, corte); x = x[x.recencia <= DIAS_ABANDONO].copy()
        x["edad"] = x.edad.mask(x.edad_faltante.astype(bool))
        fut = ped[(ped.fecha_pedido >= corte) & (ped.fecha_pedido < corte + pd.Timedelta(days=DIAS_ABANDONO))]
        y = (~x.cliente_id.isin(fut.cliente_id)).astype(int)
        p = exp.probabilidad(x)
        r.append({"corte": corte.strftime("%Y-%m"), "clientes": len(x), "auc": round(float(roc_auc_score(y, p)), 3), "tasa_abandono_pct": round(100 * float(y.mean()), 1),
                  "probabilidad_media_pct": round(100 * float(p.mean()), 1), "en_entrenamiento": corte >= CORTE_ENTRENAMIENTO})
        print(f"corte {r[-1]['corte']} · AUC {r[-1]['auc']}")
    return r


def registro(meta: dict) -> list[dict]:
    ev = json.loads((REPORTS / "evaluacion.json").read_text(encoding="utf-8"))["resultados"]
    datos = {"Asociación": "ventas_items.csv", "Clustering": "clientes_variables.csv", "Series temporales": "serie_diaria.csv", "Grafos": "ventas_items.csv",
             "Regresión": "panel_producto_mes.csv", "Clasificación": "abandono_dataset.csv", "Minería de textos": "opiniones.csv"}
    filas = []
    for e in ev:
        ruta = PROCESSED / datos.get(e["tecnica"], "")
        filas.append({"tecnica": e["tecnica"], "modelo": e["modelo"], "version": "1.0", "fecha": "2026-09-30", "datos": datos.get(e["tecnica"]),
                      "huella": huella(ruta) if ruta.is_file() else None, "metrica": e["metrica"], "resultado": e["resultado"], "estado": "En producción"})
    return filas


def main() -> dict:
    exp, meta = cargar_explicador()
    cols = meta["variables"]
    ab = pd.read_csv(PROCESSED / "abandono_dataset.csv"); ab["edad"] = ab.edad.mask(ab.edad_faltante.astype(bool))
    act = pd.read_csv(REPORTS / "app" / "riesgo_variables.csv")
    variables = sorted(({"variable": c, "psi": round(psi(ab[c], act[c]), 4), "media_entrenamiento": round(float(ab[c].mean()), 3), "media_actual": round(float(act[c].mean()), 3)} for c in cols),
                       key=lambda v: -v["psi"])
    for v in variables:
        v["estado"] = estado(v["psi"])
    p_ref, p_act = exp.probabilidad(ab), exp.probabilidad(act)
    psi_pred = round(psi(pd.Series(p_ref), pd.Series(p_act)), 4)

    t = cargar_procesados()
    temporal = desempeno_temporal(exp, t)
    validos = [x for x in temporal if not x["en_entrenamiento"]]
    auc_ult = validos[-1]["auc"]
    general, motivo = decidir(variables, psi_pred, auc_ult, importantes(meta))
    salida = {
        "modelo": "Abandono", "version": meta["version"], "ventana": {"referencia": "Entrenamiento (corte 2026-04-04)", "actual": "Compradores activos al 2026-09-30",
                                                                        "filas_referencia": len(ab), "filas_actual": len(act)},
        "umbrales": {"psi_vigilar": PSI_VIGILAR, "psi_reentrenar": PSI_REENTRENAR, "auc_reentrenar": AUC_REENTRENAR},
        "estado_general": general, "motivo": motivo, "variables_con_drift": sum(v["psi"] > PSI_VIGILAR for v in variables), "variables_total": len(variables),
        "variables": variables, "prediccion": {"psi": psi_pred, "estado": estado(psi_pred), "media_referencia_pct": round(100 * float(p_ref.mean()), 1), "media_actual_pct": round(100 * float(p_act.mean()), 1)},
        "desempeno": temporal, "auc_ultimo_corte": auc_ult, "corte_ultimo": validos[-1]["corte"], "ultimo_entrenamiento": meta["entrenado"],
    }
    reg = registro(meta)
    (REPORTS / "monitoreo.json").write_text(json.dumps(salida, ensure_ascii=False, indent=1), encoding="utf-8")
    (REPORTS / "modelos" / "registro.json").write_text(json.dumps(reg, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Estado: {general} · variables con PSI > {PSI_VIGILAR}: {salida['variables_con_drift']} de {len(variables)} · PSI predicción {psi_pred}")
    return salida


if __name__ == "__main__":
    main()
