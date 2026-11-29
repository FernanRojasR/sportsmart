# frontend

Dashboard para usuarios de negocio, analistas y la sustentación.

## Aplicación web (semana 16) · `web/`

React + TypeScript + Vite + Tailwind CSS v4 + ECharts, según la guía UX/UI del proyecto. Consume la API de `backend/`.

```bash
cd frontend/web
npm ci
npm run dev       # http://localhost:5173 (requiere la API en el puerto 8000)
npm run build     # compila en dist/, que la API sirve en producción
```

| Ruta | Pantalla | Técnica |
|---|---|---|
| `/` | Inicio: KPIs, pronóstico, alertas, segmentos, sentimiento y estado de modelos | Todas |
| `/clientes/segmentos` | Segmentación | Clustering |
| `/clientes/riesgo` | Riesgo de abandono | Clasificación |
| `/clientes/:id` | Ficha 360° del cliente | Todas, con SHAP |
| `/ventas/pronostico` | Pronóstico de ventas | Series de tiempo |
| `/ventas/factores` | Factores de ventas | Regresión |
| `/productos/asociacion` | Compras conjuntas | Reglas de asociación |
| `/productos/relaciones` | Relaciones entre productos | Grafos |
| `/opiniones` | Opiniones de clientes | Minería de textos |
| `/modelos/evaluacion` | Evaluación comparativa | Todas |
| `/modelos/explicabilidad` | Explicabilidad (SHAP, LIME, simulador) | Clasificación y regresión |
| `/modelos/monitoreo` | Monitoreo (drift, desempeño, versiones) | Clasificación |
| `/modelos/auditoria` | Auditoría de predicciones | API |

Estructura de `web/src/`:

- `styles/tokens.css`: tokens de color, tipografía, radios y sombras (§3 de la guía).
- `charts/`: tema de ECharts y gráficos reutilizables (waterfall SHAP, medidor de riesgo, barras de importancia).
- `components/`: layout (sidebar, topbar, buscador `Ctrl + K`), KpiCard, ChartCard, DataTable, insignias de estado, avisos y recorrido de la demo.
- `api/`: cliente con respaldo estático, hooks de TanStack Query y tipos de las respuestas.
- `lib/`: formato numérico peruano (`13 968 142`, `70,9 %`, `S/ 1 358 062`), diccionario de variables a lenguaje de negocio y umbrales.
- `pages/`: una página por pantalla.

Convenciones: ningún color HEX fuera de los tokens o de `charts/theme.ts`; ninguna cifra formateada a mano; el estado siempre con ícono y texto, nunca solo color.

## Prototipo Streamlit (semanas 10 y 13)

Se mantiene como consola del analista y plan B.

```bash
pip install -r requirements.txt
python -m src.pipeline --sin-datos   # necesario para consultar clientes
streamlit run frontend/app.py
```

- `app.py`: páginas del dashboard.
- `datos.py`: carga y consultas, sin dependencias de Streamlit.
