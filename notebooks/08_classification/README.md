# 08_classification

Predicción de abandono (churn: sin compra en 180 días). Modelos: regresión logística, Naive Bayes, SVM, Random Forest y XGBoost, con y sin SMOTE. Métricas: AUC, PR-AUC, recall, precisión y F1.

- `08_clasificacion_abandono.ipynb`: compara modelos, elige el umbral, explica con SHAP y LIME (global y por cliente) y puntúa a los compradores activos. Salidas: `reports/clasificacion.json`, `reports/modelos/abandono_xgb.json`, `reports/modelos/abandono_meta.json` y `reports/app/riesgo_clientes.csv`.

Nombre sugerido: `08_<tema>.ipynb`
