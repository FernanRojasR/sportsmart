"""Minería de textos de las opiniones: sentimiento, aspectos, temas, términos y tendencia.

Sentimiento: TF-IDF (unigramas y bigramas) + regresión logística entrenada con la puntuación
(4-5 estrellas = positivo, 1-2 = negativo). La partición agrupa por texto para que un mismo comentario
no aparezca en entrenamiento y prueba. Aspectos: diccionario por cláusula. Temas: NMF sobre TF-IDF.
El modelo se exporta a JSON y se aplica sin scikit-learn (función `Analizador`), igual en la API.
Salidas: reports/textos.json, reports/modelos/textos_sentimiento.json y reports/app/opiniones_clientes.csv.
Uso:  python -m src.models.textos
"""
from __future__ import annotations

import json
import math
import re
import unicodedata
from collections import Counter
from itertools import combinations
from pathlib import Path

META_F1 = 0.75
VERSION = "1.0"
UMBRAL_POSITIVO, UMBRAL_NEGATIVO = 0.6, 0.4

STOPWORDS = set("""a al algo algun alguna algunas alguno algunos ante antes como con contra cual cuando de del desde donde durante e el ella ellas ellos en entre era eran es esa esas ese eso esos esta estaba estas este esto estos fue fueron ha han hasta hay la las le les lo los me mi mis muy mas para por porque que se ser si sin sobre son su sus te tu un una unas uno unos y ya yo mismo misma les nos pero aunque""".split())
NEUTRAS = {"cliente", "clientes", "pedido", "producto", "llego", "fue", "no", "nadie", "nada", "ni", "nunca", "tampoco", "mas"}  # no se resaltan
NEGADORES = {"no", "nunca", "nadie", "nada", "ni", "tampoco"}
SEPARADORES = re.compile(r"[.;!?]+|,|\bpero\b|\baunque\b|\bsin embargo\b", re.IGNORECASE)
PALABRA = re.compile(r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+")

# El orden importa: "producto" y "pedido" son genéricos y solo cuentan si no hay otro aspecto en la cláusula.
ASPECTOS = {
    "Entrega": ["envio", "envios", "llego", "llegaron", "llegada", "courier", "retraso", "demora", "demoro", "tarde", "entrega", "entregaron", "caja", "fecha", "despacho", "esperado", "estado"],
    "Calidad": ["calidad", "material", "tela", "costura", "descosio", "suela", "despego", "comodas", "comodo", "comoda", "premium", "color", "foto", "defectuoso", "durable", "resistente"],
    "Talla": ["talla", "tallas", "pequena", "grande", "medida", "horma"],
    "Precio": ["precio", "caro", "cara", "barato", "cuesta", "descuento", "vale", "costo", "oferta"],
    "Atención": ["atencion", "whatsapp", "consulta", "mensajes", "respondio", "respondieron", "resolvieron", "asesor", "soporte", "servicio", "cambio", "reclamo"],
}
SUSTANTIVOS_ASPECTO = {"envio", "envios", "entrega", "courier", "caja", "fecha", "despacho", "calidad", "material", "tela", "costura", "suela", "color", "foto", "talla", "tallas",
                       "medida", "horma", "precio", "costo", "descuento", "atencion", "whatsapp", "consulta", "mensajes", "asesor", "soporte", "servicio",
                       "producto", "productos", "zapatillas", "prenda", "articulo", "pedido"}
GENERICOS = {"Producto": ["producto", "productos", "zapatillas", "articulo", "prenda", "pedido"]}


def sin_tildes(t: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", t) if unicodedata.category(c) != "Mn")


def tokens(texto: str) -> list[str]:
    """Minúsculas, sin tildes, sin stopwords. Los negadores se conservan y se unen a la palabra siguiente."""
    palabras = [sin_tildes(p.lower()) for p in PALABRA.findall(texto or "")]
    r, negar = [], False
    for p in palabras:
        if p in NEGADORES:
            negar = True; r.append(p); continue
        if p in STOPWORDS:
            continue
        r.append(f"no_{p}" if negar else p); negar = False
    return r


def analizador(texto: str) -> list[str]:
    t = tokens(texto)
    return t + [f"{a} {b}" for a, b in zip(t, t[1:])]


def clausulas(texto: str) -> list[str]:
    return [c.strip() for c in SEPARADORES.split(texto or "") if c and len(c.strip()) > 2]


def aspectos_de(clausula: str) -> list[str]:
    palabras = {sin_tildes(p.lower()) for p in PALABRA.findall(clausula)}
    encontrados = [a for a, claves in ASPECTOS.items() if palabras & set(claves)]
    if not encontrados and palabras & set(GENERICOS["Producto"]):
        encontrados = ["Calidad"]
    return encontrados


class Analizador:
    """Aplica el modelo exportado: TF sublineal x IDF, normalización L2 y logística."""

    def __init__(self, modelo: dict):
        self.vocab = modelo["vocabulario"]; self.idf = modelo["idf"]; self.coef = modelo["coef"]; self.intercepto = modelo["intercepto"]
        self.version = modelo.get("version", VERSION)

    @classmethod
    def desde_archivo(cls, ruta: Path) -> "Analizador":
        return cls(json.loads(Path(ruta).read_text(encoding="utf-8")))

    def prob_positivo(self, texto: str) -> float:
        cuenta = Counter(t for t in analizador(texto) if t in self.vocab)
        if not cuenta:
            return 0.5
        pesos = {t: (1 + math.log(n)) * self.idf[self.vocab[t]] for t, n in cuenta.items()}
        norma = math.sqrt(sum(v * v for v in pesos.values())) or 1.0
        z = self.intercepto + sum(self.coef[self.vocab[t]] * v / norma for t, v in pesos.items())
        return 1 / (1 + math.exp(-z))

    @staticmethod
    def polaridad(p: float) -> str:
        return "Positivo" if p >= UMBRAL_POSITIVO else "Negativo" if p <= UMBRAL_NEGATIVO else "Neutro"

    def analizar(self, texto: str) -> dict:
        partes = clausulas(texto) or [texto]
        detalle, por_aspecto = [], {}
        for c in partes:
            p = self.prob_positivo(c); pol = self.polaridad(p); asp = aspectos_de(c)
            detalle.append({"texto": c, "probabilidad_positivo": round(p, 3), "sentimiento": pol, "aspectos": asp})
            for a in asp:
                por_aspecto.setdefault(a, []).append(2 * p - 1)
        polos = {d["sentimiento"] for d in detalle}
        puntaje = sum(2 * d["probabilidad_positivo"] - 1 for d in detalle) / len(detalle)
        general = "Mixto" if {"Positivo", "Negativo"} <= polos else self.polaridad((puntaje + 1) / 2)
        aspectos = {a: {"sentimiento": self.polaridad((sum(v) / len(v) + 1) / 2), "puntaje": round(sum(v) / len(v), 3)} for a, v in por_aspecto.items()}
        return {"sentimiento": general, "puntaje": round(puntaje, 3), "clausulas": detalle, "aspectos": aspectos,
                "resaltado": self.resaltar(texto), "terminos_clave": self.terminos_clave(texto), "version": self.version}

    def peso(self, termino: str) -> float:
        i = self.vocab.get(termino)
        return 0.0 if i is None else self.coef[i]

    def resaltar(self, texto: str, umbral: float = 0.8) -> list[dict]:
        """Tramos del texto original marcados como positivo, negativo o aspecto."""
        claves = {k: a for a, ks in {**ASPECTOS, **GENERICOS}.items() for k in ks}
        r, negar = [], False
        for m in PALABRA.finditer(texto or ""):
            w = sin_tildes(m.group().lower())
            if w in NEGADORES:
                negar = True; continue
            if w in STOPWORDS:
                continue
            peso = self.peso(f"no_{w}" if negar else w); negar = False
            if w in SUSTANTIVOS_ASPECTO:
                tipo = "aspecto"
            elif w in NEUTRAS:
                tipo = None
            else:
                tipo = "positivo" if peso >= umbral else "negativo" if peso <= -umbral else ("aspecto" if w in claves else None)
            if tipo:
                r.append({"inicio": m.start(), "fin": m.end(), "tipo": tipo, "aspecto": claves.get(w)})
        return r

    def terminos_clave(self, texto: str, n: int = 5) -> list[dict]:
        t = [x for x in dict.fromkeys(analizador(texto)) if x in self.vocab and x not in NEUTRAS and not x.startswith("no_") or x.startswith("no_") and x in self.vocab]
        t.sort(key=lambda x: -abs(self.peso(x)))
        return [{"termino": x, "peso": round(self.peso(x), 3)} for x in t[:n]]


# ---------------------------------------------------------------- entrenamiento (requiere scikit-learn)

def _entrenar(opiniones):
    import numpy as np
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import accuracy_score, f1_score
    from sklearn.model_selection import GroupShuffleSplit

    from src.config import SEED
    d = opiniones[opiniones.puntuacion != 3].copy(); d["y"] = (d.puntuacion >= 4).astype(int)
    tr, te = next(GroupShuffleSplit(1, test_size=.25, random_state=SEED).split(d, d.y, groups=d.comentario))
    a, b = d.iloc[tr], d.iloc[te]
    vec = TfidfVectorizer(analyzer=analizador, sublinear_tf=True, min_df=2)
    xa, xb = vec.fit_transform(a.comentario), vec.transform(b.comentario)
    m = LogisticRegression(max_iter=3000, class_weight="balanced", C=3).fit(xa, a.y)
    p = m.predict(xb)
    mayoritaria = np.full(len(b), int(a.y.mode()[0]))
    metr = {"f1_macro": round(float(f1_score(b.y, p, average="macro")), 3), "f1_negativo": round(float(f1_score(b.y, p, pos_label=0)), 3),
            "f1_positivo": round(float(f1_score(b.y, p)), 3), "exactitud": round(float(accuracy_score(b.y, p)), 3),
            "referencia_f1_macro": round(float(f1_score(b.y, mayoritaria, average="macro")), 3), "referencia_nombre": "Clase mayoritaria",
            "entrenamiento": len(a), "prueba": len(b), "textos_distintos_entrenamiento": int(a.comentario.nunique()), "textos_distintos_prueba": int(b.comentario.nunique()),
            "textos_compartidos": len(set(a.comentario) & set(b.comentario))}
    # Modelo final con todas las opiniones etiquetadas
    vec_f = TfidfVectorizer(analyzer=analizador, sublinear_tf=True, min_df=2); xf = vec_f.fit_transform(d.comentario)
    mf = LogisticRegression(max_iter=3000, class_weight="balanced", C=3).fit(xf, d.y)
    vocab = {t: int(i) for t, i in vec_f.vocabulary_.items()}
    modelo = {"version": VERSION, "vocabulario": vocab, "idf": [round(float(v), 6) for v in vec_f.idf_], "coef": [round(float(v), 6) for v in mf.coef_[0]], "intercepto": float(mf.intercept_[0])}
    # Comprobación: la implementación sin scikit-learn reproduce la del modelo
    an = Analizador(modelo); muestra = d.comentario.head(200)
    dif = max(abs(an.prob_positivo(t) - q) for t, q in zip(muestra, mf.predict_proba(vec_f.transform(muestra))[:, 1]))
    assert dif < 1e-4, f"La puntuación exportada difiere en {dif}"
    return modelo, metr


def _temas_nmf(textos, k: int = 6) -> list[dict]:
    from sklearn.decomposition import NMF
    from sklearn.feature_extraction.text import TfidfVectorizer

    from src.config import SEED
    vec = TfidfVectorizer(analyzer=lambda t: tokens(t), min_df=5); x = vec.fit_transform(textos)
    nmf = NMF(k, random_state=SEED, init="nndsvda", max_iter=500).fit(x)
    vocab = vec.get_feature_names_out(); w = nmf.transform(x).argmax(axis=1)
    r = []
    for i, comp in enumerate(nmf.components_):
        top = [vocab[j] for j in comp.argsort()[::-1][:6]]
        asp = Counter(a for t in top for a in aspectos_de(t)).most_common(1)
        r.append({"tema": i + 1, "terminos": top, "aspecto": asp[0][0] if asp else "General", "opiniones": int((w == i).sum())})
    return sorted(r, key=lambda x: -x["opiniones"])


def _terminos_por_puntuacion(d, n: int = 8) -> dict:
    from sklearn.feature_extraction.text import TfidfVectorizer
    vec = TfidfVectorizer(analyzer=analizador, min_df=5); x = vec.fit_transform(d.comentario); voc = vec.get_feature_names_out()
    r = {}
    for s in range(1, 6):
        m = (d.puntuacion == s).to_numpy()
        if m.sum():
            media = x[m].mean(axis=0).A1; r[str(s)] = [{"termino": voc[j], "peso": round(float(media[j]), 4)} for j in media.argsort()[::-1][:n]]
    return r


def _coocurrencias(textos, n: int = 12) -> list[dict]:
    pares, solos, total = Counter(), Counter(), 0
    for t in textos:
        u = sorted(set(tokens(t))); total += 1; solos.update(u); pares.update(combinations(u, 2))
    r = []
    for (a, b), c in pares.items():
        if c >= 30:
            pmi = math.log((c * total) / (solos[a] * solos[b]))
            r.append({"a": a, "b": b, "veces": c, "pmi": round(pmi, 2)})
    return sorted(r, key=lambda x: (-x["pmi"], -x["veces"]))[:n]


def main() -> dict:
    import pandas as pd

    from src.config import PROCESSED, REPORTS
    op = pd.read_csv(PROCESSED / "opiniones.csv", parse_dates=["fecha"])
    con = op[op.comentario.fillna("").str.strip().str.len() > 0].copy()
    modelo, metr = _entrenar(con)
    an = Analizador(modelo)

    # Cada comentario distinto se analiza una sola vez
    unicos = {t: an.analizar(t) for t in con.comentario.unique()}
    con["sentimiento"] = con.comentario.map(lambda t: unicos[t]["sentimiento"])
    con["puntaje"] = con.comentario.map(lambda t: unicos[t]["puntaje"])
    con["aspectos"] = con.comentario.map(lambda t: "|".join(f"{a}:{'+' if v['sentimiento'] == 'Positivo' else '-' if v['sentimiento'] == 'Negativo' else '='}" for a, v in unicos[t]["aspectos"].items()))
    con["mes"] = con.fecha.dt.strftime("%Y-%m")

    filas = []
    for _, r in con.iterrows():
        for a, v in unicos[r.comentario]["aspectos"].items():
            filas.append({"aspecto": a, "sentimiento": v["sentimiento"], "mes": r.mes, "comentario": r.comentario, "puntuacion": r.puntuacion})
    asp = pd.DataFrame(filas)
    temas = []
    for a, g in asp.groupby("aspecto"):
        vc = g.sentimiento.value_counts()
        neg = g[g.sentimiento == "Negativo"].comentario.value_counts().head(4).index.tolist()
        pos = g[g.sentimiento == "Positivo"].comentario.value_counts().head(4).index.tolist()
        temas.append({"aspecto": a, "menciones": len(g), "negativas": int(vc.get("Negativo", 0)), "positivas": int(vc.get("Positivo", 0)), "neutras": int(vc.get("Neutro", 0)),
                      "pct_negativas": round(100 * float(vc.get("Negativo", 0)) / len(g), 1), "ejemplos_negativos": neg, "ejemplos_positivos": pos})
    temas.sort(key=lambda x: -x["negativas"])

    meses = sorted(con.mes.unique())
    tendencia = {"meses": meses, "negativas_pct": [round(100 * float((g.sentimiento.isin(["Negativo", "Mixto"])).mean()), 1) for _, g in con.groupby("mes")],
                 "por_aspecto": {a: [round(100 * float((g[g.mes == m].sentimiento == "Negativo").mean()), 1) if (g.mes == m).any() else None for m in meses] for a, g in asp.groupby("aspecto")}}

    at = pd.read_csv(PROCESSED / "atencion.csv")
    reclamos = at[at.tipo == "Reclamo"].tema.value_counts()

    estrellas = op.puntuacion.dropna().astype(int)
    dist_modelo = con.sentimiento.value_counts()
    salida = {
        "datos": {"opiniones": len(op), "con_comentario": len(con), "textos_distintos": int(con.comentario.nunique()), "puntuacion_media": round(float(op.puntuacion.mean()), 2)},
        "sentimiento": {"modelo": "TF-IDF (1-2 gramas) + regresión logística", **metr, "meta_f1": META_F1, "cumple_meta": metr["f1_macro"] > META_F1,
                        "advertencia": f"Resultado optimista: los {int(con.comentario.nunique())} comentarios distintos combinan unas pocas frases base del generador; con textos reales se espera un F1 menor."},
        "distribucion": {"Positivo": int(dist_modelo.get("Positivo", 0)), "Neutro": int(dist_modelo.get("Neutro", 0)), "Negativo": int(dist_modelo.get("Negativo", 0)), "Mixto": int(dist_modelo.get("Mixto", 0))},
        "estrellas": {str(s): int((estrellas == s).sum()) for s in range(1, 6)},
        "temas": temas, "temas_nmf": _temas_nmf(con.comentario.tolist()), "terminos_por_puntuacion": _terminos_por_puntuacion(con),
        "coocurrencias": _coocurrencias(con.comentario.tolist()), "tendencia": tendencia,
        "reclamos_atencion": {k: int(v) for k, v in reclamos.items()}, "aspecto_mas_negativo": temas[0]["aspecto"] if temas else None,
        "ejemplos": {"Positivo": "La calidad de la tela es excelente y el envío fue rápido.", "Negativo": "El pedido llegó con retraso y nadie respondió mis mensajes.",
                     "Mixto": "El producto llegó rápido, pero la atención al cliente fue deficiente."},
        "version": VERSION,
    }
    (REPORTS / "modelos").mkdir(parents=True, exist_ok=True); (REPORTS / "app").mkdir(parents=True, exist_ok=True)
    (REPORTS / "modelos" / "textos_sentimiento.json").write_text(json.dumps(modelo, ensure_ascii=False), encoding="utf-8")
    (REPORTS / "textos.json").write_text(json.dumps(salida, ensure_ascii=False, indent=1), encoding="utf-8")
    ult = con.sort_values("fecha", ascending=False).groupby("cliente_id").head(3)
    ult.assign(fecha=ult.fecha.dt.strftime("%Y-%m-%d"))[["cliente_id", "fecha", "puntuacion", "comentario", "sentimiento", "puntaje", "aspectos"]].to_csv(REPORTS / "app" / "opiniones_clientes.csv", index=False)
    print(f"F1 macro {metr['f1_macro']} (referencia {metr['referencia_f1_macro']}) · textos compartidos entre particiones: {metr['textos_compartidos']} · aspecto más negativo: {salida['aspecto_mas_negativo']}")
    return salida


if __name__ == "__main__":
    main()
