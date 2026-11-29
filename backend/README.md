# backend

API de SportSmart Analytics (FastAPI). Sirve los resultados versionados en `reports/`, las predicciones del modelo de abandono con su explicación (SHAP y LIME), el análisis de comentarios y el registro de auditoría. En producción también sirve la aplicación web compilada (`frontend/web/dist`).

- `api/main.py`: rutas. Documentación interactiva en `http://localhost:8000/docs`.
- `services/datos.py`: lectura de reportes y tablas de `reports/app/`, búsqueda de clientes, recomendaciones y textos de negocio.
- `services/modelos.py`: carga los modelos desde `reports/modelos/` (XGBoost en JSON y modelo de sentimiento en JSON; sin pickle).
- `services/auditoria.py`: tabla SQLite `predicciones_log`.
- `models/esquemas.py`: esquemas de entrada (Pydantic).

## Ejecutar en desarrollo

```bash
pip install -r requirements.txt
uvicorn backend.api.main:app --reload --port 8000
```

## Rutas principales

| Método | Ruta | Uso |
|---|---|---|
| GET | `/api/resumen` | KPIs, ventas, alertas y estado de los modelos (Inicio) |
| GET | `/api/segmentos`, `/api/segmentos/clientes` | Segmentación y lista paginada |
| GET | `/api/clientes/buscar?q=`, `/api/clientes/{id}` | Buscador y ficha 360° |
| GET | `/api/clasificacion/resumen`, `/api/clasificacion/clientes` | Riesgo de abandono |
| POST | `/api/clasificacion/predecir` | Probabilidad + SHAP; acepta `cambios` para el simulador. Se registra en auditoría |
| GET/POST | `/api/explicabilidad/global`, `/api/explicabilidad/local` | SHAP global, SHAP o LIME local |
| GET | `/api/series`, `/api/regresion`, `/api/asociacion`, `/api/grafos` | Ventas y productos |
| GET/POST | `/api/textos/resumen`, `/api/textos/analizar` | Opiniones |
| GET | `/api/evaluacion`, `/api/monitoreo`, `/api/auditoria` | Modelos |

## Variables de entorno

| Variable | Por defecto | Uso |
|---|---|---|
| `SPORTSMART_AUDITORIA` | `backend/data/auditoria.sqlite` | Archivo SQLite del registro de auditoría |
| `SPORTSMART_WEB` | `frontend/web/dist` | Carpeta de la aplicación web compilada |
| `SPORTSMART_CORS` | (vacío) | Orígenes permitidos, separados por comas, si el frontend se publica en otro dominio |
