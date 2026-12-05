<div align="center">

# SportSmart Perú

### Plataforma inteligente para el análisis, segmentación y predicción de clientes en el e-commerce de ropa deportiva

**Minería de Datos** · Facultad de Ingeniería de Sistemas e Informática · Universidad Nacional Mayor de San Marcos

![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/API-FastAPI-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/Web-React-61DAFB?logo=react&logoColor=black)
![XGBoost](https://img.shields.io/badge/Modelos-XGBoost-EB5B25)
![Docker](https://img.shields.io/badge/Despliegue-Docker-2496ED?logo=docker&logoColor=white)
![CRISP-DM](https://img.shields.io/badge/Metodolog%C3%ADa-CRISP--DM-0F3D3E)

### Grupo 1

| Integrantes | |
|---|---|
| Aguirre Ircash, Leonardo Esteban | Gil Sixi, Alberto Luis |
| Avila Jara, Bryan | Rojas Rojas, Max Fernando |
| Carrascal Castro, Maria Priscila | Tarqui Soncco, Nicolás Alejandro Inti |

**Docente:** Candela Arce David Felix · Lima, 2026

</div>

---

## Documentos de la entrega final

> 📌 **Producto final · Presentación 4 (semana 16).** Documentos para revisar primero:

| Documento | Descripción | Archivos |
|---|---|---|
| **Informe final** | Informe completo en APA 7: problema, datos, metodología CRISP-DM, las 7 técnicas, resultados, explicabilidad, monitoreo, despliegue, limitaciones y conclusiones. | [PDF](docs/03_presentaciones/semana16/P4_SportSmart_informe.pdf) · [Word](docs/03_presentaciones/semana16/P4_SportSmart_informe.docx) |
| **Diapositivas de la exposición** | Presentación final del proyecto: resultados de cada técnica, hallazgos para el negocio y demostración de la aplicación. | [PDF](docs/03_presentaciones/semana16/P4_SportSmart_diapositivas.pdf) · [PowerPoint](docs/03_presentaciones/semana16/P4_SportSmart_diapositivas.pptx) |
| **Aplicación web** | SportSmart Analytics: 13 pantallas con las 7 técnicas, explicaciones SHAP/LIME, monitoreo y auditoría. | [Cómo ejecutarla](#inicio-rápido) · [Despliegue](deployment/README.md) |

### Entregas anteriores

| Semana | Entrega | Fases CRISP-DM | Archivos |
|:---:|---|---|---|
| 7 | Presentación 1 | Comprensión del negocio y de los datos | [Informe](docs/03_presentaciones/semana07_comprension/P1_SportSmart_informe.docx) · [Diapositivas](docs/03_presentaciones/semana07_comprension/P1_SportSmart_diapositivas.pptx) |
| 10 y 13 | Presentaciones 2 y 3 (conjuntas) | Preparación, modelado y evaluación | [Informe](docs/03_presentaciones/semana13/P2_P3_SportSmart_informe.docx) · [Diapositivas](docs/03_presentaciones/semana13/P2_P3_SportSmart_diapositivas.pptx) |

### Documentación de apoyo

| Documento | Descripción |
|---|---|
| [Idea del proyecto](docs/00_proyecto/idea_proyecto.md) · [KPIs](docs/00_proyecto/kpis.md) | Problema, objetivos, alcance, cronograma e indicadores de éxito |
| [CRISP-DM](docs/01_metodologia/crisp_dm.md) · [Evaluación comparativa](docs/01_metodologia/evaluacion_comparativa.md) | Metodología y comparación de modelos contra sus referencias |
| [Diccionario de datos](docs/02_datos/diccionario_datos.xlsx) · [Informe de calidad](docs/02_datos/informe_calidad.md) | 92 campos de las 13 tablas y problemas de calidad detectados |
| [Arquitectura](docs/04_arquitectura/README.md) | Componentes de la plataforma y capturas de la aplicación |

---

## Contenido

1. [Documentos de la entrega final](#documentos-de-la-entrega-final)
2. [Resumen](#resumen)
3. [Resultados principales](#resultados-principales)
4. [La aplicación](#la-aplicación)
5. [Arquitectura](#arquitectura)
6. [Inicio rápido](#inicio-rápido)
7. [Estructura del repositorio](#estructura-del-repositorio)
8. [Convenciones](#convenciones)

---

## Resumen

SportSmart Perú es una tienda online de ropa y calzado deportivo que registra pedidos, pagos, envíos, campañas, navegación, atención y opiniones de sus clientes, pero solo los usa para reportes descriptivos. El análisis inicial muestra que:

- **48,0 %** de los 15 000 clientes registrados no tiene ninguna compra válida entre enero de 2023 y setiembre de 2026.
- **70,9 %** de quienes sí compraron lleva más de 180 días sin hacerlo.
- **20 %** de los compradores genera el **65,5 %** de las ventas.

La plataforma integra **13 fuentes de datos** y aplica **7 técnicas de minería de datos** para responder **18 preguntas de negocio**. Los resultados se consultan en una aplicación web con explicaciones por cliente, monitoreo de los modelos y auditoría de cada predicción.

| Pregunta de negocio | Técnica |
|---|---|
| ¿Qué productos se compran juntos? | Reglas de asociación |
| ¿Qué tipos de clientes tenemos? | Clustering |
| ¿Cuánto venderemos? | Series de tiempo |
| ¿Cómo se conectan clientes y productos? | Grafos |
| ¿Qué explica las ventas? | Regresión |
| ¿Quién abandonará? | Clasificación |
| ¿Qué opinan los clientes? | Minería de textos |

> **Sobre los datos:** SportSmart Perú es una empresa ficticia. El proyecto usa un dataset sintético de **13 tablas y 487 056 registros** (enero de 2023 a setiembre de 2026) que replica la operación de un e-commerce peruano e incluye problemas de calidad a propósito. Diccionario de 92 campos en [`docs/02_datos/`](docs/02_datos/).

📄 Problema, objetivos, alcance y cronograma: [`docs/00_proyecto/idea_proyecto.md`](docs/00_proyecto/idea_proyecto.md)

---

## Resultados principales

Las siete técnicas cumplen la meta propuesta y superan a una referencia simple.

| Técnica | Modelo elegido | Métrica | Resultado | Meta | Referencia simple |
|---|---|---|:---:|:---:|---|
| Asociación | FP-Growth, por subcategoría | Reglas con lift > 1,5 y soporte ≥ 1 % | **58** | ≥ 1 regla | 0 · canastas al azar |
| Clustering | K-Means sobre RFM, 3 segmentos | Silhouette | **0,412** | > 0,4 | 0,214 · tercios de puntaje RFM |
| Series de tiempo | Prophet con calendario y campañas | MAPE semanal | **5,78 %** | < 15 % | 9,14 % · mismo día hace 52 semanas |
| Grafos | Louvain sobre producto-producto | Modularidad | **0,356** | > 0,3 | 0,169 · compras al azar |
| Regresión | XGBoost, por producto y mes | R² | **0,735** | > 0,6 | 0,643 · promedio móvil de 3 meses |
| Clasificación | XGBoost, abandono a 180 días | AUC | **0,795** | > 0,75 | 0,763 · días sin comprar |
| Minería de textos | TF-IDF + regresión logística | F1 de sentimiento | **0,999** | > 0,75 | 0,463 · clase mayoritaria |

**Hallazgos clave para el negocio:**

- Los **Valiosos inactivos** (33 % de los compradores) generaron el **57 % de las ventas** históricas y hoy casi no compran: es la mayor oportunidad.
- **737 compradores activos** tienen riesgo alto de abandono, con **S/ 225 445** de valor futuro; lo que más pesa es el tiempo sin comprar.
- Se esperan **S/ 1 358 062** en ventas durante los próximos 90 días (+10,7 % frente al mismo periodo del año anterior).
- **Entrega** concentra las quejas y **Talla** tiene la mayor proporción de opiniones negativas (30,8 %).

Detalle completo, metodología y limitaciones en el [informe final](docs/03_presentaciones/semana16/P4_SportSmart_informe.pdf).

---

## La aplicación

**SportSmart Analytics** reúne las siete técnicas en 13 pantallas: Inicio, Segmentación, Riesgo de abandono, Ficha 360°, Pronóstico, Factores de ventas, Compras conjuntas, Relaciones, Opiniones, Evaluación, Explicabilidad, Monitoreo y Auditoría.

| Inicio | Ficha 360° del cliente |
|:---:|:---:|
| ![Pantalla de inicio](docs/04_arquitectura/capturas/inicio.png) | ![Ficha 360° del cliente](docs/04_arquitectura/capturas/ficha.png) |
| Estado del negocio, pronóstico, alertas y estado de los modelos | Segmento, riesgo con explicación SHAP, qué ofrecerle y sus opiniones |

Cada predicción se explica con **SHAP y LIME**, se registra en la **auditoría** con su versión de modelo, y el **monitoreo** vigila el data drift (PSI) y el desempeño en el tiempo.

---

## Arquitectura

```mermaid
flowchart LR
    A[(13 tablas<br/>data/raw)] --> B[Preparación y<br/>características<br/>src/data · src/features]
    B --> C[7 técnicas de<br/>minería de datos<br/>src/models]
    C --> D[Evaluación y<br/>explicabilidad<br/>SHAP · LIME]
    C --> E[(Resultados y modelos<br/>versionados<br/>reports/)]
    E --> F[API FastAPI<br/>backend/]
    F --> G[Aplicación web<br/>React · frontend/web]
    E --> H[Monitoreo<br/>drift y versiones]
    F --> I[(Auditoría<br/>SQLite)]
```

En producción, un **único contenedor Docker** sirve la API y la aplicación web compilada. Guía completa en [`deployment/README.md`](deployment/README.md).

---

## Inicio rápido

**Con Docker (recomendado):**

```bash
docker compose up --build web       # aplicación web + API en http://localhost:8000
docker compose run --rm pipeline    # regenera datos, EDA y diccionario
docker compose up notebooks         # Jupyter en http://localhost:8888
```

**Sin Docker:**

```bash
pip install -r requirements.txt

python -m src.pipeline              # genera datos + EDA + diccionario
python -m src.pipeline --sin-datos  # solo EDA + diccionario con los CSV actuales
pytest -q                           # pruebas
uvicorn backend.api.main:app --port 8000      # API (documentación en http://localhost:8000/docs)
cd frontend/web && npm ci && npm run dev      # aplicación web en http://localhost:5173
streamlit run frontend/app.py                 # prototipo Streamlit (semanas 10 y 13)
```

---

## Estructura del repositorio

```
sportsmart/
├── README.md
├── requirements.txt
├── Dockerfile                ← imagen del pipeline de datos
├── docker-compose.yml        ← servicios pipeline, notebooks y web
│
├── data/
│   ├── raw/                  ← 13 CSV originales (no editar)
│   ├── processed/            ← datos limpios y variables
│   └── external/             ← fuentes externas
│
├── notebooks/
│   ├── 01_eda/               ← ✅ análisis exploratorio y calidad
│   ├── 02_preparation/       ← ✅ preparación e ingeniería de características
│   ├── 03_association/       ← ✅ reglas de asociación
│   ├── 04_clustering/        ← ✅ segmentación de clientes
│   ├── 05_timeseries/        ← ✅ pronóstico de ventas
│   ├── 06_graphs/            ← ✅ relaciones entre productos
│   ├── 07_regression/        ← ✅ regresión de ventas
│   ├── 08_classification/    ← ✅ clasificación del abandono
│   └── 09_nlp/               ← ✅ minería de textos
│
├── src/
│   ├── config.py             ← rutas y parámetros comunes
│   ├── pipeline.py           ← ejecuta todo el flujo de datos
│   ├── data/                 ← ✅ generación, EDA y diccionario
│   ├── features/             ← ✅ preparación, variables y selección
│   ├── models/               ← ✅ las 7 técnicas
│   ├── evaluation/           ← ✅ comparación de modelos
│   ├── explainability/       ← ✅ SHAP y LIME
│   └── monitoring/           ← ✅ drift, desempeño y versiones
│
├── backend/                  ← ✅ API FastAPI y auditoría
├── frontend/                 ← ✅ aplicación web React y prototipo Streamlit
├── tests/                    ← ✅ pruebas de datos, modelos, API y prototipo
│
├── docs/
│   ├── 00_proyecto/          ← ✅ idea del proyecto y KPIs
│   ├── 01_metodologia/       ← ✅ CRISP-DM y criterios de éxito
│   ├── 02_datos/             ← ✅ diccionario de datos
│   ├── 03_presentaciones/    ← ✅ informes y diapositivas (P1 a P4)
│   └── 04_arquitectura/      ← ✅ arquitectura y capturas de la aplicación
│
├── reports/                  ← ✅ resultados JSON, modelos, datos de la app y figuras
└── deployment/               ← ✅ Dockerfile de producción y guía de despliegue
```

Cada carpeta tiene su propio `README.md` con el detalle de su contenido.

---

## Convenciones

- Notebooks numerados `NN_tema.ipynb`, dentro de la carpeta de su técnica.
- La lógica reutilizable vive en `src/`; los notebooks solo la importan y muestran resultados.
- `data/raw` nunca se modifica; todo lo derivado va a `data/processed`.
- Ramas: `main` (entregas), `dev` (integración) y `feature/<tema>` por técnica.
