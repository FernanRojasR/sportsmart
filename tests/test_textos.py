"""Pruebas de minería de textos. Ejecutar: pytest -q"""
import pytest

from src.config import REPORTS
from src.models.textos import Analizador, aspectos_de, clausulas, tokens

MODELO = REPORTS / "modelos" / "textos_sentimiento.json"


def test_tokens_quita_tildes_y_une_negaciones():
    assert tokens("Nadie respondió mis mensajes") == ["nadie", "no_respondio", "mensajes"]


def test_clausulas_separa_por_pero_y_puntos():
    assert clausulas("Llegó rápido, pero la talla vino pequeña. Buen precio") == ["Llegó rápido", "la talla vino pequeña", "Buen precio"]


def test_aspecto_generico_solo_sin_otro_aspecto():
    assert aspectos_de("el producto llegó rápido") == ["Entrega"]
    assert aspectos_de("el producto es bonito") == ["Calidad"]


@pytest.fixture(scope="module")
def analizador():
    if not MODELO.exists():
        pytest.skip("Falta ejecutar python -m src.models.textos")
    return Analizador.desde_archivo(MODELO)


def test_comentario_mixto_de_la_guia(analizador):
    r = analizador.analizar("El producto llegó rápido, pero la atención al cliente fue deficiente.")
    assert r["sentimiento"] == "Mixto"
    assert r["aspectos"]["Entrega"]["sentimiento"] == "Positivo" and r["aspectos"]["Atención"]["sentimiento"] == "Negativo"


def test_resaltado_apunta_a_palabras_del_texto(analizador):
    t = "El pedido llegó con retraso"
    tipos = {t[x["inicio"]:x["fin"]]: x["tipo"] for x in analizador.resaltar(t)}
    assert tipos["retraso"] == "negativo" and tipos["pedido"] == "aspecto"


def test_texto_sin_vocabulario_es_neutro(analizador):
    assert analizador.prob_positivo("xyzzy qwerty") == 0.5
