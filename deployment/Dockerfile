# Imagen de producción de SportSmart Analytics: API FastAPI + aplicación web compilada, en un solo servicio.
# Construir desde la raíz del repo:  docker build -f deployment/Dockerfile -t sportsmart-web .

# ---- Etapa 1: compilar la aplicación web (React + Vite)
FROM node:22-alpine AS web
WORKDIR /web
COPY frontend/web/package.json frontend/web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/web/ ./
RUN npm run build

# ---- Etapa 2: API y archivos estáticos
FROM python:3.11-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000 \
    WORKERS=2 \
    SPORTSMART_AUDITORIA=/app/datos/auditoria.sqlite \
    SPORTSMART_WEB=/app/frontend/web/dist

COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

# Solo lo que la API necesita: código, resultados versionados y modelos en JSON (no requiere data/)
COPY src/ src/
COPY backend/ backend/
COPY reports/ reports/
COPY --from=web /web/dist frontend/web/dist

# Copia estática de las respuestas GET para el modo sin conexión, y usuario sin privilegios
RUN python -m backend.exportar_respaldo frontend/web/dist/respaldo \
 && useradd --create-home --uid 1000 app \
 && mkdir -p /app/datos && chown -R app /app/datos
USER app

EXPOSE 8000
VOLUME ["/app/datos"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD python -c "import os,urllib.request;urllib.request.urlopen(f'http://127.0.0.1:{os.environ[\"PORT\"]}/api/salud')"
CMD ["sh", "-c", "uvicorn backend.api.main:app --host 0.0.0.0 --port ${PORT} --workers ${WORKERS} --proxy-headers --forwarded-allow-ips='*'"]
