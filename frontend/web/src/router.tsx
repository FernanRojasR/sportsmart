import { lazy } from "react";
import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";

// Cada página se carga bajo demanda: ECharts y las tablas solo se descargan cuando hacen falta.
const Inicio = lazy(() => import("@/pages/Inicio"));
const Segmentacion = lazy(() => import("@/pages/Segmentacion"));
const Riesgo = lazy(() => import("@/pages/Riesgo"));
const NoEncontrada = lazy(() => import("@/pages/NoEncontrada"));

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <Inicio /> },
      { path: "clientes/segmentos", element: <Segmentacion /> },
      { path: "clientes/riesgo", element: <Riesgo /> },
      { path: "*", element: <NoEncontrada /> },
    ],
  },
]);
