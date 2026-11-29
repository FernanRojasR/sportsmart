"""Pruebas de los servicios de la API. Ejecutar: pytest -q"""
import importlib

import pytest

from backend.services import datos as d


@pytest.fixture()
def auditoria(tmp_path, monkeypatch):
    monkeypatch.setenv("SPORTSMART_AUDITORIA", str(tmp_path / "log.sqlite"))
    from backend.services import auditoria as a
    return importlib.reload(a)


def test_auditoria_registra_y_lista(auditoria):
    i = auditoria.registrar("Abandono", "1.0", "Predicción", "C00001", "48 % · Medio", {"cliente_id": "C00001"}, {"probabilidad": 48.0}, 12.3)
    r = auditoria.listar()
    assert r["total"] == 1 and r["hoy"] == 1 and r["filas"][0]["id"] == i
    assert auditoria.detalle(i)["salida"] == {"probabilidad": 48.0}
    assert auditoria.listar(modelo="Textos")["filas"] == []


def test_detalle_inexistente(auditoria):
    assert auditoria.detalle(999) is None


def test_limpiar_convierte_nan_en_none():
    assert d.limpiar({"a": float("nan"), "b": [1.0, float("inf")]}) == {"a": None, "b": [1.0, None]}


def test_recomendacion_sin_compras_y_por_nivel():
    assert "primera compra" in d.recomendacion_texto(None, None, None, None, None)
    assert "reactivación" in d.recomendacion_texto("Valiosos inactivos", None, None, None, "Jogger")
    t = d.recomendacion_texto("Alto valor activos", "Alto", "recencia", .2, "Jogger")
    assert "riesgo alto" in t and "días desde su última compra" in t and "envío prioritario" in t


def test_recomendar_excluye_lo_que_ya_compra():
    r = d.recomendar(["Casaca cortaviento", "Jogger"])
    assert all(x["consecuente"] not in ("Casaca cortaviento", "Jogger") for x in r)
    assert [x["lift"] for x in r] == sorted((x["lift"] for x in r), reverse=True)
