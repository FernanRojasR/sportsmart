# src/monitoring

Seguimiento de deriva de datos y desempeño de modelos en el tiempo.

- `drift.py`: PSI por variable y de la predicción (entrenamiento frente a compradores activos al cierre), AUC por fecha de corte y registro de versiones de los siete modelos. Ejecutar: `python -m src.monitoring.drift`. Salidas: `reports/monitoreo.json` y `reports/modelos/registro.json`.

Reglas: PSI < 0,10 estable · 0,10 a 0,25 vigilar · > 0,25 reentrenar si afecta a una de las cinco variables más influyentes, si cambia la distribución de las predicciones o si el AUC baja de 0,70.

La auditoría de predicciones (tabla `predicciones_log`) la registra la API en SQLite; ver `backend/README.md`.
