# deployment

Despliegue de **SportSmart Analytics**: un solo servicio que expone la API (FastAPI) y la aplicación web compilada (React). La imagen está en [`Dockerfile`](Dockerfile) de esta carpeta; el `Dockerfile` de la raíz sigue siendo el del pipeline de datos.

```
navegador ──► uvicorn :8000
               ├── /api/*        FastAPI (backend/api/main.py)
               ├── /assets/*     archivos de la web compilada
               ├── /respaldo/*   copia estática de las respuestas GET
               └── /*            index.html (rutas de la aplicación)
```

La imagen no necesita `data/`: usa los resultados versionados en `reports/` y los modelos en JSON de `reports/modelos/`. El único estado que se escribe es el registro de auditoría (SQLite) en `/app/datos`.

## 1. Local con Docker

```bash
docker compose up --build web
# http://localhost:8000          aplicación
# http://localhost:8000/docs     documentación de la API
```

El volumen `auditoria` conserva el registro de predicciones entre reinicios.

## 2. Local sin Docker

```bash
pip install -r requirements.txt
cd frontend/web && npm ci && npm run build && cd ../..
python -m backend.exportar_respaldo frontend/web/dist/respaldo   # opcional: modo sin conexión
uvicorn backend.api.main:app --port 8000
```

Para desarrollar con recarga en caliente, usar dos terminales: `uvicorn backend.api.main:app --reload --port 8000` y `cd frontend/web && npm run dev` (http://localhost:5173, con proxy de `/api` al puerto 8000).

## 3. En la nube (Render, Railway, Fly.io u otro servicio con Docker)

1. Crear un servicio web desde el repositorio con **Dockerfile** `deployment/Dockerfile` y contexto la raíz del repo.
2. Puerto: el contenedor lee la variable `PORT` (por defecto 8000); la mayoría de plataformas la define sola.
3. Ruta de salud: `/api/salud`.
4. Montar un disco persistente en `/app/datos` para no perder la auditoría al redesplegar. Sin disco, la aplicación funciona igual, pero el registro se reinicia.

## 4. Web y API en dominios distintos (opcional)

Si la web se publica como sitio estático (por ejemplo Netlify o Vercel) y la API aparte:

- Compilar la web con `VITE_API_URL=https://mi-api.example.com npm run build`.
- En la API, definir `SPORTSMART_CORS=https://mi-web.example.com`.
- Copiar el respaldo a `frontend/web/dist/respaldo` antes de publicar: si la API no responde, la web muestra los últimos resultados guardados.

## Variables de entorno

| Variable | Por defecto | Uso |
|---|---|---|
| `PORT` | `8000` | Puerto de uvicorn |
| `WORKERS` | `2` | Procesos de uvicorn |
| `SPORTSMART_AUDITORIA` | `/app/datos/auditoria.sqlite` | Archivo del registro de auditoría |
| `SPORTSMART_WEB` | `/app/frontend/web/dist` | Carpeta de la web compilada |
| `SPORTSMART_CORS` | (vacío) | Orígenes permitidos si la web está en otro dominio |
| `VITE_API_URL` | (vacío) | Solo al compilar la web: URL de la API si no es el mismo dominio |

## Actualizar los modelos

Los modelos se entrenan fuera de la imagen y se versionan en `reports/`:

```bash
python -m src.pipeline --sin-datos      # todo el flujo con los CSV actuales
# o solo los pasos de la semana 16:
python -m src.models.clasificacion && python -m src.models.textos
python -m src.evaluation.comparacion && python -m src.monitoring.drift && python -m src.exportar_app
```

Después se confirman los cambios de `reports/` y se vuelve a desplegar. La versión del modelo se registra en `reports/modelos/registro.json` y aparece en Monitoreo y en cada registro de auditoría.

## Lista de verificación antes de la sustentación

- [ ] `docker compose up --build web` levanta sin errores y `/api/salud` responde.
- [ ] Probar a 1366×768 con el zoom del navegador al 100 % y en pantalla completa (F11).
- [ ] Abrir la ficha del cliente de ejemplo (buscador `Ctrl + K`) y comprobar que aparece en Auditoría.
- [ ] Analizar los 3 comentarios de ejemplo en Opiniones.
- [ ] Recorrer el guion con «Ver recorrido de demo» en Inicio.
