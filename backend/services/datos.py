"""Lectura de los resultados versionados en reports/ y consultas para la API. Todo se carga una sola vez."""
from __future__ import annotations

import json
import math
from functools import lru_cache

import pandas as pd

from src.config import FECHA_CORTE, REPORTS

APP = REPORTS / "app"
FECHA = pd.Timestamp(FECHA_CORTE)

VARIABLE_NEGOCIO = {
    "recencia": "Días desde su última compra", "frecuencia": "Pedidos totales", "frecuencia_180d": "Pedidos en los últimos 180 días", "monetario": "Gasto total",
    "monetario_180d": "Gasto en los últimos 180 días", "ticket_medio": "Ticket promedio", "ticket_max": "Ticket máximo", "pct_retraso": "Entregas con retraso",
    "tasa_devolucion": "Tasa de devoluciones", "devoluciones": "Devoluciones", "reclamos": "Reclamos", "puntuacion_media": "Puntuación media de sus opiniones",
    "tasa_clic": "Clics en campañas", "tasa_apertura": "Apertura de correos", "campanias_recibidas": "Campañas recibidas", "pct_con_campania": "Pedidos con campaña",
    "carritos_abandonados": "Carritos abandonados", "antiguedad": "Antigüedad como cliente (días)", "longitud": "Días entre su primera y última compra",
    "intervalo_medio": "Días promedio entre compras", "dias_entrega_medio": "Días promedio de entrega", "n_subcategorias": "Subcategorías compradas", "edad": "Edad",
}


def limpiar(v):
    """Convierte NaN e infinitos a None para que el JSON sea válido."""
    if isinstance(v, float) and (math.isnan(v) or math.isinf(v)):
        return None
    if isinstance(v, dict):
        return {k: limpiar(x) for k, x in v.items()}
    if isinstance(v, list):
        return [limpiar(x) for x in v]
    return v


def registros(df: pd.DataFrame) -> list[dict]:
    return limpiar(json.loads(df.to_json(orient="records", force_ascii=False)))


@lru_cache(maxsize=None)
def reporte(nombre: str) -> dict:
    return json.loads((REPORTS / f"{nombre}.json").read_text(encoding="utf-8"))


@lru_cache(maxsize=None)
def tabla(nombre: str, carpeta: str = "app") -> pd.DataFrame:
    base = APP if carpeta == "app" else REPORTS
    return pd.read_csv(base / f"{nombre}.csv")


@lru_cache(maxsize=None)
def registro_modelos() -> list[dict]:
    return json.loads((REPORTS / "modelos" / "registro.json").read_text(encoding="utf-8"))


def clientes() -> pd.DataFrame:
    return tabla("clientes")


def cliente(cliente_id: str) -> pd.Series | None:
    c = clientes(); f = c[c.cliente_id == cliente_id.strip().upper()]
    return None if f.empty else f.iloc[0]


def buscar_clientes(q: str, n: int = 8) -> list[dict]:
    q = q.strip().upper()
    if not q:
        return []
    c = clientes()
    m = c[c.cliente_id.str.contains(q, regex=False)].head(n)
    return registros(m[["cliente_id", "segmento", "nivel", "departamento", "deporte_preferido", "con_compras"]])


def reglas() -> pd.DataFrame:
    return tabla("reglas_asociacion", "reports")


def recomendar(subcategorias: list[str], n: int = 3, lift_min: float = 1.5) -> list[dict]:
    """Reglas no redundantes de un solo antecedente para lo que el cliente ya compra; excluye lo que ya tiene."""
    r = reglas()
    r = r[r.antecedente.isin(subcategorias) & ~r.redundante & (r.lift >= lift_min) & ~r.consecuente.isin(subcategorias)]
    r = r.sort_values("lift", ascending=False).drop_duplicates("consecuente").head(n)
    return registros(r[["antecedente", "consecuente", "confianza", "lift", "soporte"]])


def ejemplos_demo() -> dict:
    c = clientes(); act = c[c.nivel.notna()]
    alto = act[(act.nivel == "Alto") & (act.segmento == "Alto valor activos")].sort_values("clv", ascending=False)
    bajo = act[(act.nivel == "Bajo") & (act.segmento == "Alto valor activos")].sort_values("probabilidad")
    sin = c[~c.con_compras]
    return {"riesgo_alto": alto.cliente_id.iloc[0] if len(alto) else act.sort_values("probabilidad").cliente_id.iloc[-1],
            "riesgo_bajo": bajo.cliente_id.iloc[0] if len(bajo) else act.sort_values("probabilidad").cliente_id.iloc[0],
            "sin_compras": sin.cliente_id.iloc[0] if len(sin) else None}


def recomendacion_texto(seg: str | None, nivel: str | None, motivo: str | None, retraso: float | None, oferta: str | None) -> str:
    """Reglas simples segmento × nivel de riesgo × motivo principal. No usa IA generativa."""
    if seg is None:
        return "Cliente registrado sin compras válidas. Sugerencia: campaña de primera compra con envío gratis en su deporte preferido."
    if nivel is None:
        return ("Lleva más de 180 días sin comprar, por eso ya no se evalúa su riesgo: se considera inactivo. "
                f"Sugerencia: campaña de reactivación{f' con una oferta en {oferta}' if oferta else ''}.")
    razon = VARIABLE_NEGOCIO.get(motivo, motivo).lower() if motivo else "su comportamiento reciente"
    extra = " y envío prioritario" if retraso is not None and retraso >= .15 else ""
    valor = "valioso" if seg == "Alto valor activos" else "con valor" if seg == "Valiosos inactivos" else "ocasional"
    if nivel == "Alto":
        return f"Cliente {valor} con riesgo alto, explicado sobre todo por {razon}. Sugerencia: contacto personalizado y cupón{f' en {oferta}' if oferta else ''}{extra}."
    if nivel == "Medio":
        return f"Cliente {valor} con riesgo medio. Conviene incluirlo en la próxima campaña{f' con una oferta en {oferta}' if oferta else ''}{extra} antes de que se enfríe."
    return f"Cliente {valor} con riesgo bajo. Mantener la relación con recomendaciones{f' de {oferta}' if oferta else ''} y beneficios por fidelidad."
