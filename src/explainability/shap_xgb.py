"""Explicaciones locales y globales del modelo de abandono.

SHAP: XGBoost calcula los valores TreeSHAP exactos con pred_contribs=True (en escala logit), sin depender de la
librería shap en producción. Para mostrarlos en puntos porcentuales (pp) se reparten proporcionalmente
entre la probabilidad base y la del cliente, de modo que la suma cuadra exactamente.
LIME: modelo lineal ponderado ajustado con perturbaciones alrededor del cliente.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
import xgboost as xgb
from sklearn.linear_model import Ridge


def _sigmoide(z):
    return 1 / (1 + np.exp(-z))


class Explicador:
    def __init__(self, booster: xgb.Booster, variables: list[str], medianas: dict, desviaciones: dict):
        self.booster, self.variables = booster, list(variables)
        self.medianas = {k: float(medianas[k]) for k in self.variables}
        self.desviaciones = {k: float(desviaciones[k]) if desviaciones[k] and desviaciones[k] > 0 else 1.0 for k in self.variables}
        cero = pd.DataFrame([self.medianas])[self.variables]
        self.base_margen = float(self.booster.predict(xgb.DMatrix(cero), pred_contribs=True)[0, -1])
        self.base_probabilidad = float(_sigmoide(self.base_margen))

    def _matriz(self, x: pd.DataFrame) -> xgb.DMatrix:
        return xgb.DMatrix(x[self.variables].astype(float).fillna(self.medianas))

    def probabilidad(self, x: pd.DataFrame) -> np.ndarray:
        return self.booster.predict(self._matriz(x))

    def contribuciones(self, x: pd.DataFrame) -> pd.DataFrame:
        """Valores SHAP en logit: base_margen + suma de la fila = margen del cliente."""
        c = self.booster.predict(self._matriz(x), pred_contribs=True)[:, :-1]
        return pd.DataFrame(c, columns=self.variables, index=x.index)

    def a_puntos(self, contrib: pd.DataFrame, p: np.ndarray) -> pd.DataFrame:
        total = contrib.sum(axis=1).to_numpy()
        delta = (np.asarray(p) - self.base_probabilidad) * 100
        seguro = np.where(np.abs(total) < 1e-9, np.nan, total)
        factor = np.where(np.isnan(seguro), self.base_probabilidad * (1 - self.base_probabilidad) * 100, delta / seguro)
        return contrib.mul(factor, axis=0)

    def explicar(self, fila: pd.DataFrame, maximo: int = 6) -> dict:
        p = float(self.probabilidad(fila)[0])
        c = self.contribuciones(fila)
        pp = self.a_puntos(c, np.array([p])).iloc[0]
        orden = pp.abs().sort_values(ascending=False).index
        sel, resto = list(orden[:maximo]), list(orden[maximo:])
        valores = fila.iloc[0]
        items = [{"variable": v, "valor": None if pd.isna(valores[v]) else float(valores[v]), "pp": round(float(pp[v]), 2), "logit": round(float(c.iloc[0][v]), 4)} for v in sel]
        return {"base": round(self.base_probabilidad * 100, 2), "probabilidad": round(p * 100, 2), "contribuciones": items,
                "otras": {"n": len(resto), "pp": round(float(pp[resto].sum()), 2) if resto else 0.0}}

    def lime(self, fila: pd.DataFrame, muestras: int = 1500, semilla: int = 42, maximo: int = 8) -> dict:
        """Perturba cada variable con ruido normal de una desviación de entrenamiento y ajusta Ridge ponderado."""
        rng = np.random.default_rng(semilla)
        x0 = fila[self.variables].astype(float).fillna(self.medianas).iloc[0].to_numpy()
        s = np.array([self.desviaciones[v] for v in self.variables])
        z = rng.normal(0, 1, (muestras, len(x0))); z[0] = 0
        x = np.maximum(x0 + z * s, 0)  # las variables del modelo no son negativas
        p = self.probabilidad(pd.DataFrame(x, columns=self.variables))
        d = np.sqrt((z ** 2).sum(axis=1)); ancho = 0.75 * np.sqrt(len(x0))
        w = np.exp(-(d ** 2) / ancho ** 2)
        r = Ridge(alpha=1.0).fit(z, p, sample_weight=w)
        pesos = pd.Series(r.coef_ * 100, index=self.variables)  # pp por una desviación de cambio
        orden = pesos.abs().sort_values(ascending=False).index[:maximo]
        pred_local = float(r.predict(np.zeros((1, len(x0))))[0])
        return {"pesos": [{"variable": v, "pp_por_desviacion": round(float(pesos[v]), 2), "valor": float(x0[self.variables.index(v)])} for v in orden],
                "probabilidad_local": round(pred_local * 100, 2), "r2_local": round(float(r.score(z, p, sample_weight=w)), 3), "muestras": muestras}
