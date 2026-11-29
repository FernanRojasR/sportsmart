import { lazy } from "react";
import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";

// Cada página se carga bajo demanda: ECharts y las tablas solo se descargan cuando hacen falta.
const Inicio = lazy(() => import("@/pages/Inicio"));
const Segmentacion = lazy(() => import("@/pages/Segmentacion"));
const Riesgo = lazy(() => import("@/pages/Riesgo"));
const Ficha360 = lazy(() => import("@/pages/Ficha360"));
const Pronostico = lazy(() => import("@/pages/Pronostico"));
const Factores = lazy(() => import("@/pages/Factores"));
const Asociacion = lazy(() => import("@/pages/Asociacion"));
const Relaciones = lazy(() => import("@/pages/Relaciones"));
const Opiniones = lazy(() => import("@/pages/Opiniones"));
const Evaluacion = lazy(() => import("@/pages/Evaluacion"));
const Explicabilidad = lazy(() => import("@/pages/Explicabilidad"));
const Monitoreo = lazy(() => import("@/pages/Monitoreo"));
const Auditoria = lazy(() => import("@/pages/Auditoria"));
const NoEncontrada = lazy(() => import("@/pages/NoEncontrada"));

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <Inicio /> },
      { path: "clientes/segmentos", element: <Segmentacion /> },
      { path: "clientes/riesgo", element: <Riesgo /> },
      { path: "clientes", element: <Ficha360 /> },
      { path: "clientes/:id", element: <Ficha360 /> },
      { path: "ventas/pronostico", element: <Pronostico /> },
      { path: "ventas/factores", element: <Factores /> },
      { path: "productos/asociacion", element: <Asociacion /> },
      { path: "productos/relaciones", element: <Relaciones /> },
      { path: "opiniones", element: <Opiniones /> },
      { path: "modelos/evaluacion", element: <Evaluacion /> },
      { path: "modelos/explicabilidad", element: <Explicabilidad /> },
      { path: "modelos/monitoreo", element: <Monitoreo /> },
      { path: "modelos/auditoria", element: <Auditoria /> },
      { path: "*", element: <NoEncontrada /> },
    ],
  },
]);
