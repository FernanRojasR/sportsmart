# SportSmart Perú · Plataforma Inteligente de Clientes

**Plataforma Inteligente para el Análisis, Segmentación y Predicción de Clientes en el e-commerce de ropa deportiva**

Proyecto del curso **Minería de Datos** — Facultad de Ingeniería de Sistemas e Informática, UNMSM. Metodología **CRISP-DM**.

> Empresa y datos ficticios, con fines académicos.

---

## 💡 Idea del proyecto

SportSmart Perú es una tienda online de ropa y calzado deportivo que registra pedidos, pagos, envíos, campañas, navegación, atención y opiniones de sus clientes, pero solo los usa para reportes descriptivos. El EDA inicial muestra que **el 48,0 % de los 15 000 clientes registrados no tiene ninguna compra válida entre ene-2023 y sep-2026**, que **el 70,9 % de quienes sí compraron lleva más de 180 días sin hacerlo** y que **el 20 % de los compradores genera el 65,5 % de las ventas**.

La plataforma integra 13 fuentes de datos y aplica minería de datos para:

| Pregunta de negocio | Técnica |
|---|---|
| ¿Qué productos se compran juntos? | Reglas de asociación |
| ¿Qué tipos de clientes tenemos? | Clustering |
| ¿Cuánto venderemos? | Series de tiempo |
| ¿Cómo se conectan clientes y productos? | Grafos |
| ¿Cuánto gastará un cliente? | Regresión |
| ¿Quién abandonará? | Clasificación |
| ¿Qué opinan los clientes? | NLP |

📄 Detalle completo (problema, objetivos, alcance, stakeholders, cronograma): [`docs/00_proyecto/idea_proyecto.md`](docs/00_proyecto/idea_proyecto.md)

## 📊 Datos

Dataset sintético integrado: **13 tablas, 487 056 registros** (ene-2023 a sep-2026), con problemas de calidad intencionales para la fase de comprensión de datos. Diccionario de 92 campos en [`docs/02_datos/`](docs/02_datos/).

## 🗂️ Estructura

```
sportsmart/
├── README.md                ← este archivo (idea + guía)
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
│
├── data/
│   ├── raw/                 ← 13 CSV originales (no editar)
│   ├── processed/           ← datos limpios y features
│   └── external/            ← fuentes externas
│
├── notebooks/
│   ├── 01_eda/              ← ✅ 01_eda_calidad.ipynb
│   ├── 02_preparation/      ← ✅ 02_preparacion.ipynb, 02_caracteristicas.ipynb
│   ├── 03_association/      ← ✅ 03_reglas_asociacion.ipynb
│   ├── 04_clustering/       ← ✅ 04_segmentacion.ipynb
│   ├── 05_timeseries/       ← ✅ 05_pronostico_ventas.ipynb
│   ├── 06_graphs/           ← ✅ 06_relaciones_grafos.ipynb
│   ├── 07_regression/       ← ✅ 07_regresion_ventas.ipynb
│   ├── 08_classification/   ← ✅ 08_clasificacion_abandono.ipynb
│   └── 09_nlp/              ← ✅ 09_mineria_textos.ipynb
│
├── src/
│   ├── config.py            ← rutas y parámetros comunes
│   ├── pipeline.py          ← ejecuta todo el flujo de datos
│   ├── data/                ← ✅ generar_dataset.py, eda_calidad.py, diccionario.py
│   ├── features/            ← ✅ preparacion.py, variables.py, seleccion.py
│   ├── models/              ← ✅ asociacion, clustering, series, grafos, regresion, clasificacion, textos
│   ├── evaluation/          ← ✅ comparacion.py, graficos.py
│   ├── explainability/      ← ✅ shap_xgb.py (SHAP y LIME)
│   └── monitoring/          ← ✅ drift.py (PSI, desempeño y versiones)
│
├── backend/                 ← ✅ API FastAPI (api/, services/, models/) y auditoría
├── frontend/                ← ✅ web/ (React, aplicación final) y app.py (prototipo Streamlit)
├── tests/                   ← ✅ pruebas de datos, modelos, API y prototipo
│
├── docs/
│   ├── 00_proyecto/         ← ✅ idea del proyecto y KPIs
│   ├── 01_metodologia/      ← ✅ CRISP-DM y criterios de éxito
│   ├── 02_datos/            ← ✅ diccionario de datos
│   ├── 03_presentaciones/   ← ✅ diapositivas e informes P1 a P4 y guion de la exposición
│   └── 04_arquitectura/     ← ✅ arquitectura de la plataforma
│
├── reports/                 ← ✅ resultados JSON, modelos/, app/ y figures/
└── deployment/              ← ✅ Dockerfile de producción y guía de despliegue
```

Cada carpeta tiene un `README.md` que explica qué va dentro.

## ▶️ Cómo ejecutar

```bash
pip install -r requirements.txt

python -m src.pipeline              # genera datos + EDA + diccionario
python -m src.pipeline --sin-datos  # solo EDA + diccionario con los CSV actuales
pytest -q                           # pruebas de integridad de datos
jupyter lab                         # abrir notebooks/
streamlit run frontend/app.py       # primer prototipo del dashboard
uvicorn backend.api.main:app --port 8000          # API (http://localhost:8000/docs)
cd frontend/web && npm ci && npm run dev          # aplicación web en http://localhost:5173
```

Con Docker:

```bash
docker compose run --rm pipeline    # pipeline
docker compose up notebooks         # Jupyter en http://localhost:8888
docker compose up --build web       # aplicación web + API en http://localhost:8000
```

## 📅 Avance por entregas

| Semana | Entrega | Fases CRISP-DM | Estado |
|---|---|---|---|
| 7 | Presentación 1 | Comprensión del negocio y de los datos | ✅ |
| 10 | Presentación 2 | Preparación y primeros modelos | ✅ (presentación conjunta con la semana 13) |
| 13 | Presentación 3 | Modelado y evaluación | ✅ (presentación conjunta con la semana 10) |
| 16 | Presentación 4 | Clasificación, minería de textos, explicabilidad, monitoreo y despliegue | ✅ |

## 👥 Equipo

| Integrante | Rol |
|---|---|
| Max Fernando Rojas Rojas | |
| Carrascal Castro Maria Priscila | |
| Gil Sixi Alberto Luis | |

## 📌 Convenciones

- Notebooks numerados: `NN_tema.ipynb` dentro de la carpeta de su técnica.
- Lógica reutilizable en `src/`; los notebooks solo la importan y muestran resultados.
- `data/raw` nunca se modifica; todo lo derivado va a `data/processed`.
- Ramas: `main` (entregas), `dev` (integración), `feature/<tema>` por técnica.
