"""Guarda una copia estática de las respuestas GET de la API para que la web muestre los últimos resultados
si el servidor de modelos no responde (guía UX §8.15). Las predicciones en vivo siguen requiriendo la API.

Uso:  python -m backend.exportar_respaldo [carpeta]   (por defecto frontend/web/public/respaldo)
"""
import json
import sys
from pathlib import Path

from fastapi.encoders import jsonable_encoder

from backend.api import main as api

# Nombre del archivo = ruta sin /api/ y con "/" cambiado por "_" (ver frontend/web/src/api/client.ts)
RUTAS = {
    "meta": api.meta, "resumen": api.resumen, "segmentos": api.segmentos,
    "clasificacion_resumen": api.clasificacion_resumen, "clasificacion_clientes": api.clasificacion_clientes,
    "series": api.series, "regresion": api.regresion, "asociacion": api.asociacion, "grafos": api.grafos,
    "textos_resumen": api.textos_resumen, "evaluacion": api.evaluacion, "monitoreo": api.monitoreo,
}


def main() -> None:
    destino = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / "frontend" / "web" / "public" / "respaldo"
    destino.mkdir(parents=True, exist_ok=True)
    for nombre, f in RUTAS.items():
        (destino / f"{nombre}.json").write_text(json.dumps(jsonable_encoder(f()), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Respaldo de {len(RUTAS)} respuestas en {destino}")


if __name__ == "__main__":
    main()
