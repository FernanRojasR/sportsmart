"""Modelos desplegados: abandono (XGBoost + SHAP/LIME) y sentimiento (TF-IDF + logística), leídos desde JSON."""
from __future__ import annotations

import json
from functools import lru_cache

import pandas as pd
import xgboost as xgb

from src.config import REPORTS
from src.explainability.shap_xgb import Explicador
from src.models.textos import Analizador

MODELOS = REPORTS / "modelos"


@lru_cache(maxsize=None)
def meta_abandono() -> dict:
    return json.loads((MODELOS / "abandono_meta.json").read_text(encoding="utf-8"))


@lru_cache(maxsize=None)
def explicador() -> Explicador:
    m = meta_abandono()
    b = xgb.Booster(); b.load_model(str(MODELOS / "abandono_xgb.json"))
    return Explicador(b, m["variables"], m["medianas"], m["desviaciones"])


@lru_cache(maxsize=None)
def analizador() -> Analizador:
    return Analizador.desde_archivo(MODELOS / "textos_sentimiento.json")


@lru_cache(maxsize=None)
def variables_activos() -> pd.DataFrame:
    return pd.read_csv(REPORTS / "app" / "riesgo_variables.csv").set_index("cliente_id")


def fila_cliente(cliente_id: str, cambios: dict | None = None) -> pd.DataFrame | None:
    v = variables_activos()
    if cliente_id not in v.index:
        return None
    f = v.loc[[cliente_id]].copy()
    for k, val in (cambios or {}).items():
        if k in f.columns and val is not None:
            f[k] = float(val)
    return f


def nivel(p: float) -> str:
    m = meta_abandono()
    return "Alto" if p >= m["umbral_alto"] else "Medio" if p >= m["umbral_medio"] else "Bajo"
