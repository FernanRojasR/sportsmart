"""API de SportSmart Analytics. Sirve los resultados de los modelos, las predicciones con explicación,
el registro de auditoría y, en producción, la aplicación web compilada (frontend/web/dist).

Desarrollo:  uvicorn backend.api.main:app --reload --port 8000
"""
from __future__ import annotations

import os
import time
from pathlib import Path

import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from backend.models.esquemas import AnalizarTexto, ExplicarLocal, Predecir
from backend.services import auditoria
from backend.services import datos as d
from backend.services import modelos as m
from src.config import FECHA_CORTE

VERSION_API = "1.0.0"
WEB = Path(os.environ.get("SPORTSMART_WEB", Path(__file__).resolve().parents[2] / "frontend" / "web" / "dist"))

app = FastAPI(title="SportSmart Analytics API", version=VERSION_API, description="Resultados y predicciones de los modelos de minería de datos. Datos ficticios, con fines académicos.")
app.add_middleware(GZipMiddleware, minimum_size=1024)
if os.environ.get("SPORTSMART_CORS"):
    app.add_middleware(CORSMiddleware, allow_origins=os.environ["SPORTSMART_CORS"].split(","), allow_methods=["*"], allow_headers=["*"])


def _no_encontrado(cliente_id: str):
    raise HTTPException(404, f"No encontramos al cliente {cliente_id.upper()}. Revisa el código o busca por otro.")


# ------------------------------------------------------------------ general

@app.get("/api/salud")
def salud():
    return {"estado": "ok", "version": VERSION_API}


@app.get("/api/meta")
def meta():
    return {"fecha_corte": FECHA_CORTE, "version_modelos": m.meta_abandono()["version"], "version_api": VERSION_API, "datos_simulados": True,
            "ejemplos": d.ejemplos_demo(), "variables": d.VARIABLE_NEGOCIO}


@app.get("/api/resumen")
def resumen():
    prep, eda, ser, clu, ev, cl, tx, mon = (d.reporte(n) for n in ("preparacion", "eda", "series", "clustering", "evaluacion", "clasificacion", "textos", "monitoreo"))
    f90 = ser["pronostico_futuro"]["90"]
    pron = d.tabla("pronostico_ventas", "reports").assign(mes=lambda x: x.fecha.str[:7]).groupby("mes", as_index=False).pronostico.sum()
    per = {p["segmento"]: p for p in clu["perfil_segmentos"]}
    c = d.clientes(); alto = c[c.nivel == "Alto"]
    alertas = [
        {"tipo": "advertencia", "valor": per["Valiosos inactivos"]["clientes"], "texto": "clientes valiosos inactivos", "detalle": "Generaron el {:.1f} % de las ventas".format(per["Valiosos inactivos"]["pct_ventas"]).replace(".", ","),
         "enlace": "/clientes/segmentos?segmento=Valiosos%20inactivos"},
        {"tipo": "peligro", "valor": int(len(alto)), "texto": "compradores activos con riesgo alto", "detalle": f"Riesgo de abandono de {int(cl['puntuacion']['umbral_alto'] * 100)} % o más", "enlace": "/clientes/riesgo?nivel=Alto"},
        {"tipo": "peligro", "valor": None, "texto": f"{tx['aspecto_mas_negativo']}: aspecto con más menciones negativas", "detalle": f"{tx['temas'][0]['negativas']:,} menciones negativas en opiniones".replace(",", " "), "enlace": "/opiniones?tab=temas"},
        {"tipo": {"Estable": "exito", "Vigilar": "advertencia", "Reentrenar": "peligro"}[mon["estado_general"]], "valor": None,
         "texto": {"Estable": "Sin drift en los modelos", "Vigilar": "Modelo de abandono en vigilancia", "Reentrenar": "Modelo de abandono por reentrenar"}[mon["estado_general"]],
         "detalle": f"{mon['variables_con_drift']} de {mon['variables_total']} variables con cambios; AUC {str(mon['auc_ultimo_corte']).replace('.', ',')}", "enlace": "/modelos/monitoreo"},
    ]
    return d.limpiar({
        "kpis": {"ventas": prep["ventas_validas"]["soles_despues"], "pedidos": prep["ventas_validas"]["pedidos_despues"], "compradores": clu["clientes"], "registrados": eda["eda"]["clientes_unicos"],
                 "pct_sin_compra": eda["eda"]["pct_clientes_sin_compra_valida"], "periodo": eda["eda"]["periodo"],
                 "pronostico_90": f90["pronostico"], "variacion_90_pct": round(100 * (f90["pronostico"] / f90["mismo_periodo_anio_anterior"] - 1), 1)},
        "ventas_mensuales": [{"mes": k, "ventas": v} for k, v in ser["ventas_mensuales"].items()],
        "pronostico_mensual": d.registros(pron),
        "segmentos": [{k: p[k] for k in ("segmento", "clientes", "pct_clientes", "pct_ventas")} for p in clu["perfil_segmentos"]],
        "sentimiento": {**tx["distribucion"], "aspecto_mas_negativo": tx["aspecto_mas_negativo"], "con_comentario": tx["datos"]["con_comentario"]},
        "modelos": ev["resultados"], "alertas": alertas,
    })


# ------------------------------------------------------------------ clientes

@app.get("/api/segmentos")
def segmentos():
    c = d.reporte("clustering")
    return {k: c[k] for k in ("clientes", "perfil_segmentos", "comparacion", "atipicos_dbscan", "pca", "meta_silhouette", "estabilidad_k3", "barrido_rfm")}


ORDEN_CLIENTES = {"cliente_id", "recencia", "frecuencia", "monetario", "clv", "probabilidad"}


@app.get("/api/segmentos/clientes")
def clientes_segmento(segmento: str | None = None, q: str | None = None, atipico: bool | None = None, pagina: int = Query(1, ge=1), tam: int = Query(10, ge=1, le=10000),
                      orden: str = "monetario", desc: bool = True):
    c = d.clientes(); c = c[c.con_compras]
    if segmento:
        c = c[c.segmento == segmento]
    if atipico is not None:
        c = c[c.atipico_dbscan == atipico]
    if q:
        c = c[c.cliente_id.str.contains(q.strip().upper(), regex=False)]
    c = c.sort_values(orden if orden in ORDEN_CLIENTES else "monetario", ascending=not desc)
    pag = c.iloc[(pagina - 1) * tam: pagina * tam]
    return {"total": int(len(c)), "pagina": pagina, "tam": tam,
            "filas": d.registros(pag[["cliente_id", "segmento", "recencia", "frecuencia", "monetario", "clv", "atipico_dbscan", "nivel", "probabilidad"]])}


@app.get("/api/clientes/buscar")
def buscar(q: str = Query(..., min_length=1, max_length=12)):
    return d.buscar_clientes(q)


@app.get("/api/clientes/{cliente_id}")
def ficha(cliente_id: str):
    c = d.cliente(cliente_id)
    if c is None:
        _no_encontrado(cliente_id)
    cid = c.cliente_id
    h = d.tabla("historial"); h = h[h.cliente_id == cid]
    s = d.tabla("subcategorias_cliente"); s = s[s.cliente_id == cid]
    o = d.tabla("opiniones_clientes"); o = o[o.cliente_id == cid]
    ofertas = d.recomendar(s.subcategoria.tolist())
    activo = isinstance(c.nivel, str)
    retraso = float(m.variables_activos().loc[cid, "pct_retraso"]) if activo else None
    registro = pd.Timestamp(c.fecha_registro)
    anios = (d.FECHA - registro).days / 365.25
    todos = d.clientes()
    if activo:
        orden = todos[todos.nivel.notna()].sort_values("probabilidad", ascending=False).cliente_id.tolist()
    else:
        orden = todos.cliente_id.tolist()
    i = orden.index(cid); siguiente = orden[(i + 1) % len(orden)]
    meses = pd.period_range("2023-01", FECHA_CORTE[:7], freq="M").strftime("%Y-%m")
    serie = h.set_index("mes")[["pedidos", "ventas"]].reindex(meses, fill_value=0)
    perfil = {k: c[k] for k in ("cliente_id", "edad", "genero", "departamento", "fecha_registro", "canal_adquisicion", "deporte_preferido", "segmento", "con_compras", "atipico_dbscan")}
    return d.limpiar({
        "perfil": {**{k: (v.item() if hasattr(v, "item") else v) for k, v in perfil.items()}, "anios_cliente": round(anios, 1)},
        "kpis": {"pedidos": c.frecuencia, "gasto": c.monetario, "recencia": c.recencia, "clv": c.clv, "ticket_medio": c.ticket_medio},
        "activo": activo, "riesgo": {"probabilidad": c.probabilidad, "nivel": c.nivel, "motivo": c.motivo_principal} if activo else None,
        "historial": [{"mes": k, "pedidos": int(r.pedidos), "ventas": float(r.ventas)} for k, r in serie.iterrows()],
        "subcategorias": d.registros(s[["subcategoria", "unidades", "ultima"]]), "ofertas": ofertas,
        "opiniones": d.registros(o[["fecha", "puntuacion", "comentario", "sentimiento", "puntaje", "aspectos"]]),
        "recomendacion": d.recomendacion_texto(c.segmento if isinstance(c.segmento, str) else None, c.nivel if activo else None, c.motivo_principal if activo else None, retraso,
                                               ofertas[0]["consecuente"] if ofertas else None),
        "siguiente": siguiente,
    })


@app.get("/api/clasificacion/resumen")
def clasificacion_resumen():
    cl = d.reporte("clasificacion"); c = d.clientes()
    return d.limpiar({**{k: cl[k] for k in ("datos", "modelos", "referencia", "mejor_validacion", "desplegado", "tolerancia_despliegue", "diferencia_validacion", "meta_auc", "cumple_meta", "prueba", "puntuacion", "version")},
                      "importancia_global": cl["explicabilidad"]["importancia_global"], "clv_en_riesgo": round(float(c[c.nivel == "Alto"].clv.sum()), 2)})


@app.get("/api/clasificacion/clientes")
def clasificacion_clientes():
    c = d.clientes(); c = c[c.nivel.notna()].sort_values("probabilidad", ascending=False)
    return d.registros(c[["cliente_id", "probabilidad", "nivel", "segmento", "departamento", "motivo_principal", "motivo_pp", "clv", "recencia"]])


def _predecir(cliente_id: str, cambios: dict | None, registrar: bool, maximo: int = 6) -> dict:
    t0 = time.perf_counter()
    f = m.fila_cliente(cliente_id.strip().upper(), cambios)
    if f is None:
        if d.cliente(cliente_id) is None:
            _no_encontrado(cliente_id)
        raise HTTPException(422, "El modelo de abandono solo evalúa a compradores activos (con compras en los últimos 180 días).")
    e = m.explicador().explicar(f, maximo=maximo)
    salida = {**e, "nivel": m.nivel(e["probabilidad"] / 100), "modelo": "XGBoost", "version": m.meta_abandono()["version"], "cliente_id": f.index[0], "simulado": bool(cambios),
              "variables": d.limpiar({k: float(v) for k, v in f.iloc[0].items()})}
    ms = (time.perf_counter() - t0) * 1000
    if registrar:
        salida["id_log"] = auditoria.registrar("Abandono", salida["version"], "Simulación" if cambios else "Predicción", f.index[0],
                                               f"{str(round(e['probabilidad'], 1)).replace('.', ',')} % · {salida['nivel']}",
                                               {"cliente_id": f.index[0], "cambios": cambios or {}, "variables": d.limpiar(f.iloc[0].to_dict())}, salida, ms)
    salida["ms"] = round(ms, 1)
    return salida


@app.post("/api/clasificacion/predecir")
def predecir(p: Predecir):
    return _predecir(p.cliente_id, p.cambios, p.registrar)


# ------------------------------------------------------------------ explicabilidad

@app.get("/api/explicabilidad/global")
def explicabilidad_global(modelo: str = Query("clasificacion", pattern="^(clasificacion|regresion)$")):
    if modelo == "regresion":
        v = d.reporte("regresion")["ventas"]
        return {"modelo": "regresion", "nombre": v["mejor_modelo"], "importancia": v["importancia_variables"], "bloques": v["importancia_bloques"],
                "coeficientes": v.get("coeficientes_ridge", {}), "metodo": "Caída de R² al barajar cada variable (importancia por permutación)"}
    e = d.reporte("clasificacion")["explicabilidad"]
    rangos = m.variables_activos().describe().loc[["min", "50%", "max"]].to_dict()
    return d.limpiar({"modelo": "clasificacion", "nombre": "XGBoost", **e, "rangos": rangos, "metodo": "Media del valor SHAP absoluto (TreeSHAP) sobre la partición de prueba"})


@app.post("/api/explicabilidad/local")
def explicabilidad_local(p: ExplicarLocal):
    if p.metodo == "shap":
        return _predecir(p.cliente_id, p.cambios, p.registrar, maximo=8)
    t0 = time.perf_counter()
    f = m.fila_cliente(p.cliente_id.strip().upper(), p.cambios)
    if f is None:
        if d.cliente(p.cliente_id) is None:
            _no_encontrado(p.cliente_id)
        raise HTTPException(422, "El modelo de abandono solo evalúa a compradores activos (con compras en los últimos 180 días).")
    ex = m.explicador()
    prob = float(ex.probabilidad(f)[0]) * 100
    salida = {**ex.lime(f), "probabilidad": round(prob, 2), "nivel": m.nivel(prob / 100), "cliente_id": f.index[0], "modelo": "XGBoost", "version": m.meta_abandono()["version"]}
    ms = (time.perf_counter() - t0) * 1000
    if p.registrar:
        salida["id_log"] = auditoria.registrar("Abandono", salida["version"], "Explicación LIME", f.index[0], f"{str(round(prob, 1)).replace('.', ',')} % · {salida['nivel']}",
                                               {"cliente_id": f.index[0], "metodo": "lime"}, salida, ms)
    salida["ms"] = round(ms, 1)
    return salida


# ------------------------------------------------------------------ ventas y productos

@app.get("/api/series")
def series():
    s = d.reporte("series")
    return {**{k: s[k] for k in ("serie", "descomposicion", "prueba_6_meses", "mejor_modelo", "meta_mape_semanal", "cumple_meta", "pronostico_futuro", "supuesto_campanias", "temporada_alta_2025", "curva_prueba", "ventas_mensuales")},
            "pronostico": d.registros(d.tabla("pronostico_ventas", "reports")), "indice_mes": d.reporte("eda")["eda"]["indice_estacional_mes"]}


@app.get("/api/regresion")
def regresion():
    r = d.reporte("regresion")
    return {"ventas": r["ventas"], "valor_cliente": r.get("valor_cliente"), "predicciones": d.registros(d.tabla("predicciones_regresion", "reports"))}


@app.get("/api/asociacion")
def asociacion():
    a = d.reporte("asociacion")
    return {**a, "reglas_tabla": d.registros(d.reglas())}


@app.get("/api/grafos")
def grafos():
    g = d.reporte("grafos")
    return {**g, "nodos": d.registros(d.tabla("grafo_nodos")), "aristas": d.registros(d.tabla("grafo_aristas"))}


# ------------------------------------------------------------------ opiniones

@app.get("/api/textos/resumen")
def textos_resumen():
    return d.reporte("textos")


@app.post("/api/textos/analizar")
def textos_analizar(p: AnalizarTexto):
    t0 = time.perf_counter()
    r = m.analizador().analizar(p.texto)
    ms = (time.perf_counter() - t0) * 1000
    if p.registrar:
        r["id_log"] = auditoria.registrar("Textos", r["version"], "Sentimiento", p.texto[:60], f"{r['sentimiento']} ({str(r['puntaje']).replace('.', ',')})", {"texto": p.texto}, r, ms)
    r["ms"] = round(ms, 1)
    return r


# ------------------------------------------------------------------ modelos

@app.get("/api/evaluacion")
def evaluacion():
    return d.reporte("evaluacion")


@app.get("/api/monitoreo")
def monitoreo():
    return {**d.reporte("monitoreo"), "registro": d.registro_modelos(), "importancia": list(d.reporte("clasificacion")["explicabilidad"]["importancia_global"])[:5]}


@app.get("/api/auditoria")
def auditoria_lista(modelo: str | None = None, desde: str | None = None, hasta: str | None = None, limite: int = Query(200, ge=1, le=1000)):
    return auditoria.listar(modelo, desde, hasta, limite)


@app.get("/api/auditoria/{id_log}")
def auditoria_detalle(id_log: int):
    r = auditoria.detalle(id_log)
    if r is None:
        raise HTTPException(404, "No existe ese registro de auditoría.")
    return r


@app.get("/api/{ruta:path}", include_in_schema=False)
def api_desconocida(ruta: str):
    raise HTTPException(404, "Ruta de la API no encontrada.")


# ------------------------------------------------------------------ aplicación web compilada

if WEB.is_dir():
    app.mount("/assets", StaticFiles(directory=WEB / "assets"), name="assets")

    @app.get("/{ruta:path}", include_in_schema=False)
    def web(ruta: str):
        archivo = (WEB / ruta).resolve()
        if ruta and archivo.is_file() and WEB.resolve() in archivo.parents:
            return FileResponse(archivo)
        return FileResponse(WEB / "index.html")
