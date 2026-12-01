# Guion de la demo en vivo · Presentación 4

Duración: **7 minutos**, dentro de la presentación (diapositiva 16). Sigue el recorrido guiado de la aplicación (botón **Ver recorrido de demo** en Inicio) y añade el caso del cliente **C11138**, que es el que se explica en el informe.

## Antes de la sustentación (día anterior y 15 minutos antes)

- [ ] `docker compose up --build web` levanta sin errores y http://localhost:8000/api/salud responde `{"estado":"ok"}`.
- [ ] Navegador a 1366×768 o más, zoom al 100 % y pantalla completa (F11). Cerrar pestañas y notificaciones.
- [ ] Hacer una pasada completa del recorrido. Así la API ya está "caliente" y la Auditoría tiene registros.
- [ ] Tener abierta una segunda pestaña con http://localhost:8000/docs (por si preguntan por la API).
- [ ] Tener las diapositivas abiertas en la diapositiva 16 para volver en cuanto termine la demo.
- [ ] Plan B listo (ver al final).

**Reparto sugerido:** una persona maneja el teclado y otra narra. Quien narra no lee la pantalla: explica qué decisión de negocio permite cada vista.

## Recorrido

Atajos: **Alt + →** avanza, **Alt + ←** retrocede y **Esc** cierra el recorrido. **Ctrl + K** abre el buscador de clientes.

### 1. Inicio · 1 min

**Hacer:** abrir http://localhost:8000 y pulsar **Ver recorrido de demo**.

**Decir:** «Esta es la vista de la gerencia. En diez segundos vemos que vendimos S/ 13,99 millones, que esperamos S/ 1 358 062 en los próximos 90 días, un 10,7 % más que el año anterior, y dónde actuar: 2 598 clientes valiosos inactivos y 737 compradores con riesgo alto. Abajo, las siete técnicas cumplen su meta.»

### 2. Segmentación · 1 min

**Hacer:** Alt + →. Señalar la tarjeta naranja **Valiosos inactivos** y el mapa de segmentos.

**Decir:** «Con K-Means sobre RFM encontramos tres tipos de clientes. Los Valiosos inactivos son un tercio de los compradores y generaron el 57 % de las ventas, pero llevan una mediana de 572 días sin comprar. Es la mayor oportunidad del negocio.»

### 3. Ficha 360° · 1,5 min

**Hacer:** Alt + →. El recorrido abre un cliente de riesgo alto (C08974). Luego **Ctrl + K**, escribir `C11138` y pulsar Enter.

**Decir:** «Este es C11138, el caso del informe. Es un cliente valioso: 7 pedidos y S/ 2 407 de gasto, pero lleva 128 días sin comprar y el modelo le da 75 % de probabilidad de abandono. El gráfico *¿Por qué?* es SHAP: parte del 47 % promedio y los 128 días suman 22 puntos. En *Lo que opina* vemos que su última opinión fue negativa por un retraso y una suela despegada. Por eso el sistema recomienda contacto personalizado, un cupón en banda elástica, que es lo que suelen comprar con sus zapatillas de training, y envío prioritario.»

*(Opcional, si sobra tiempo: el enlace "Explicar con más detalle o simular cambios" lleva al simulador; bajar los días sin comprar muestra cómo cae el riesgo.)*

### 4. Opiniones · 1,5 min

**Hacer:** Alt + →. Pulsar el ejemplo **Mixto**, o escribir «El producto llegó rápido, pero la atención al cliente fue deficiente.», y luego **Analizar comentario**.

**Decir:** «Este es el ejemplo de la propuesta. El modelo divide el comentario en cláusulas: la entrega es positiva y la atención es negativa, así que la opinión es mixta. En todas las opiniones, Entrega es el aspecto con más quejas y Talla el de mayor proporción negativa.»

### 5. Monitoreo · 1 min

**Hacer:** Alt + →. Señalar el estado **Vigilar**, el gráfico de PSI y la línea del AUC.

**Decir:** «Aquí vigilamos que el modelo siga funcionando. Cambiaron tres variables de campañas, como la apertura de correos, pero ninguna es de las más influyentes y el AUC se mantiene entre 0,76 y 0,80. La regla dice "vigilar", no reentrenar. Abajo está el registro de versiones de los siete modelos.»

### 6. Auditoría · 1 min

**Hacer:** Alt + →. Señalar las primeras filas y abrir una con el botón de detalle.

**Decir:** «Las predicciones que acabamos de hacer en la demo, la de C11138 y el comentario, ya están registradas con la hora de Lima, el modelo, la versión, la entrada y la salida. Esto permite auditar cualquier decisión tomada con la plataforma.»

**Cerrar:** Esc y volver a las diapositivas (diapositiva 17).

## Preguntas probables

| Pregunta | Respuesta corta |
|---|---|
| ¿Por qué XGBoost si Random Forest fue mejor en validación? | La diferencia fue de 0,004, dentro de la tolerancia de 0,01, y XGBoost permite SHAP exacto en la API. En prueba, XGBoost tuvo el mayor AUC (0,795). |
| ¿Por qué no usaron SMOTE? | El abandono es de 46,8 %, un desbalance leve. SMOTE no cambia el AUC; el recall se controla con el umbral sin crear clientes sintéticos. |
| ¿Un F1 de 0,999 no es sospechoso? | Sí, y lo decimos: los textos simulados combinan pocas frases base. La partición agrupa por texto (0 textos compartidos), pero con textos reales esperamos un F1 menor. |
| ¿Cuál es la diferencia entre SHAP y LIME? | SHAP reparte la probabilidad exacta entre las variables según su valor actual; LIME estima cuánto cambiaría el riesgo si la variable subiera. En C11138 coinciden: la recencia domina. |
| ¿Cuándo se reentrena? | Si el AUC baja de 0,70, si el PSI de las predicciones supera 0,25 o si una de las cinco variables más influyentes supera 0,25 de PSI. |
| ¿Qué pasa si se cae el servidor? | La web muestra los últimos resultados guardados (copia estática) con un aviso. La auditoría vive en un volumen de Docker y no se pierde al reiniciar. |

## Plan B

1. **La API no responde:** la web muestra los últimos resultados guardados y avisa. Se puede seguir el recorrido; solo no se registran predicciones nuevas.
2. **Docker no levanta:** `uvicorn backend.api.main:app --port 8000` con la web ya compilada (`frontend/web/dist`).
3. **Falla el equipo o el proyector:** las diapositivas 13 y 15 tienen capturas de la auditoría y de la ficha 360°, y la 10 explica el caso C11138; narrar el recorrido sobre ellas.
