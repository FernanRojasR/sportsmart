"""Esquemas de entrada de la API (Pydantic)."""
from pydantic import BaseModel, Field


class Predecir(BaseModel):
    cliente_id: str = Field(..., min_length=2, max_length=12, examples=["C00178"])
    cambios: dict[str, float] | None = Field(None, description="Valores alternativos para el simulador «¿y si…?»")
    registrar: bool = True


class ExplicarLocal(Predecir):
    metodo: str = Field("shap", pattern="^(shap|lime)$")


class AnalizarTexto(BaseModel):
    texto: str = Field(..., min_length=5, max_length=1000, examples=["El producto llegó rápido, pero la atención al cliente fue deficiente."])
    registrar: bool = True
