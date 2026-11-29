# src/explainability

Interpretabilidad del modelo de abandono.

- `shap_xgb.py`: clase `Explicador`. Calcula valores SHAP exactos con XGBoost (`pred_contribs=True`), los convierte a puntos porcentuales y genera explicaciones LIME (modelo lineal local ponderado). La usan `src/models/clasificacion.py`, `src/monitoring/drift.py` y la API.
