"""Registro de auditoría de predicciones en SQLite (tabla predicciones_log)."""
from __future__ import annotations

import json
import os
import sqlite3
import threading
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

RUTA = Path(os.environ.get("SPORTSMART_AUDITORIA", Path(__file__).resolve().parents[1] / "data" / "auditoria.sqlite"))
ZONA = timezone(timedelta(hours=-5), "America/Lima")  # Perú no usa horario de verano
_bloqueo = threading.Lock()

ESQUEMA = """
CREATE TABLE IF NOT EXISTS predicciones_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fecha TEXT NOT NULL,
    modelo TEXT NOT NULL,
    version TEXT NOT NULL,
    tipo TEXT NOT NULL,
    entrada_resumen TEXT NOT NULL,
    resultado_resumen TEXT NOT NULL,
    entrada TEXT NOT NULL,
    salida TEXT NOT NULL,
    ms REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_log_fecha ON predicciones_log (fecha);
"""


@contextmanager
def _conexion():
    """Abre, confirma y cierra la conexión en cada operación (SQLite admite varios lectores)."""
    RUTA.parent.mkdir(parents=True, exist_ok=True)
    c = sqlite3.connect(RUTA, timeout=10)
    c.row_factory = sqlite3.Row
    try:
        c.executescript(ESQUEMA)
        yield c
        c.commit()
    finally:
        c.close()


def ahora() -> str:
    return datetime.now(ZONA).strftime("%Y-%m-%dT%H:%M:%S")


def registrar(modelo: str, version: str, tipo: str, entrada_resumen: str, resultado_resumen: str, entrada: dict, salida: dict, ms: float) -> int:
    with _bloqueo, _conexion() as c:
        cur = c.execute("INSERT INTO predicciones_log (fecha, modelo, version, tipo, entrada_resumen, resultado_resumen, entrada, salida, ms) VALUES (?,?,?,?,?,?,?,?,?)",
                        (ahora(), modelo, version, tipo, entrada_resumen[:120], resultado_resumen[:120], json.dumps(entrada, ensure_ascii=False), json.dumps(salida, ensure_ascii=False), round(ms, 1)))
        return int(cur.lastrowid)


def listar(modelo: str | None = None, desde: str | None = None, hasta: str | None = None, limite: int = 200) -> dict:
    filtros, args = [], []
    if modelo:
        filtros.append("modelo = ?"); args.append(modelo)
    if desde:
        filtros.append("fecha >= ?"); args.append(desde)
    if hasta:
        filtros.append("fecha <= ?"); args.append(hasta + "T23:59:59" if len(hasta) == 10 else hasta)
    donde = f"WHERE {' AND '.join(filtros)}" if filtros else ""
    with _conexion() as c:
        filas = [dict(r) for r in c.execute(f"SELECT id, fecha, modelo, version, tipo, entrada_resumen, resultado_resumen, ms FROM predicciones_log {donde} ORDER BY id DESC LIMIT ?", (*args, limite))]
        total = c.execute("SELECT COUNT(*), AVG(ms) FROM predicciones_log").fetchone()
        hoy = c.execute("SELECT COUNT(*) FROM predicciones_log WHERE fecha >= ?", (ahora()[:10],)).fetchone()[0]
        modelos = [r[0] for r in c.execute("SELECT DISTINCT modelo FROM predicciones_log ORDER BY modelo")]
    return {"filas": filas, "total": total[0], "ms_medio": round(total[1], 1) if total[1] is not None else None, "hoy": hoy, "modelos": modelos}


def detalle(id_log: int) -> dict | None:
    with _conexion() as c:
        r = c.execute("SELECT * FROM predicciones_log WHERE id = ?", (id_log,)).fetchone()
    if r is None:
        return None
    d = dict(r); d["entrada"] = json.loads(d["entrada"]); d["salida"] = json.loads(d["salida"])
    return d
