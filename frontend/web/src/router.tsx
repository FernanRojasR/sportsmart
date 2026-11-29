import { lazy } from "react";
import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";

// Cada página se carga bajo demanda: ECharts y las tablas solo se descargan cuando hacen falta.
const NoEncontrada = lazy(() => import("@/pages/NoEncontrada"));

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: "*", element: <NoEncontrada /> },
    ],
  },
]);
