"""Pruebas de clasificación, explicabilidad y monitoreo. Ejecutar: pytest -q"""
import numpy as np
import pandas as pd
import pytest
from xgboost import XGBClassifier

from src.explainability.shap_xgb import Explicador
from src.models.clasificacion import UMBRAL_ALTO, UMBRAL_MEDIO, metricas, nivel
from src.monitoring.drift import PSI_REENTRENAR, PSI_VIGILAR, decidir, estado, psi


@pytest.fixture(scope="module")
def explicador():
    rng = np.random.default_rng(0)
    x = pd.DataFrame({"recencia": rng.integers(0, 180, 400), "frecuencia_180d": rng.integers(0, 10, 400), "edad": rng.normal(30, 5, 400)})
    y = (x.recencia + rng.normal(0, 30, 400) > 90).astype(int)
    m = XGBClassifier(n_estimators=50, max_depth=2, verbosity=0).fit(x, y)
    return Explicador(m.get_booster(), list(x.columns), x.median().to_dict(), x.std().to_dict()), x


def test_niveles_de_riesgo():
    assert nivel(UMBRAL_ALTO) == "Alto" and nivel(UMBRAL_MEDIO) == "Medio" and nivel(UMBRAL_MEDIO - .01) == "Bajo"


def test_metricas_clasificacion():
    m = metricas([0, 0, 1, 1], [.1, .6, .4, .9])
    assert m["auc"] == .75 and m["recall"] == .5 and m["precision"] == .5


def test_shap_suma_la_probabilidad(explicador):
    e, x = explicador
    r = e.explicar(x.iloc[[3]], maximo=2)
    total = r["base"] + sum(c["pp"] for c in r["contribuciones"]) + r["otras"]["pp"]
    assert total == pytest.approx(r["probabilidad"], abs=0.05)
    assert r["otras"]["n"] == 1


def test_shap_logit_es_aditivo(explicador):
    e, x = explicador
    c = e.contribuciones(x.head(20)).sum(axis=1) + e.base_margen
    p = e.probabilidad(x.head(20))
    assert np.allclose(1 / (1 + np.exp(-c)), p, atol=1e-5)


def test_imputa_faltantes_con_medianas(explicador):
    e, x = explicador
    f = x.iloc[[0]].copy(); f["edad"] = np.nan
    g = x.iloc[[0]].copy(); g["edad"] = e.medianas["edad"]
    assert e.probabilidad(f)[0] == pytest.approx(e.probabilidad(g)[0])


def test_lime_identifica_la_variable_dominante(explicador):
    e, x = explicador
    assert e.lime(x.iloc[[5]])["pesos"][0]["variable"] == "recencia"


def test_psi_cero_con_la_misma_distribucion():
    s = pd.Series(np.random.default_rng(1).normal(size=2000))
    assert psi(s, s) == pytest.approx(0, abs=1e-9)


def test_psi_detecta_un_cambio_fuerte():
    rng = np.random.default_rng(2)
    assert psi(pd.Series(rng.normal(0, 1, 2000)), pd.Series(rng.normal(2, 1, 2000))) > PSI_REENTRENAR


def test_estados_de_drift():
    assert estado(PSI_VIGILAR / 2) == "Estable" and estado(PSI_VIGILAR + .01) == "Vigilar" and estado(PSI_REENTRENAR + .01) == "Reentrenar"


def test_decision_reentrenar_solo_si_deriva_una_variable_clave():
    v = [{"variable": "tasa_apertura", "psi": .4}, {"variable": "recencia", "psi": .01}]
    assert decidir(v, .01, .8, ["recencia"])[0] == "Vigilar"
    assert decidir(v, .01, .8, ["tasa_apertura"])[0] == "Reentrenar"
    assert decidir(v, .01, .6, ["recencia"])[0] == "Reentrenar"
