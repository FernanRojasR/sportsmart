import { Suspense, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useConexion } from "@/api/client";
import { PIE_ACADEMICO } from "@/lib/umbrales";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { CommandSearch } from "../CommandSearch";
import { EsqueletoPagina } from "../Avisos";
import { Boton } from "../ui";
import { ProveedorRecorrido } from "../RecorridoDemo";

function useAncho() {
  const [w, setW] = useState(() => window.innerWidth);
  useEffect(() => {
    const f = () => setW(window.innerWidth);
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  return w;
}

function AvisoConexion() {
  const conexion = useConexion();
  const qc = useQueryClient();
  if (conexion === "ok") return null;
  return (
    <div role="alert" className="flex items-center gap-3 border-b border-danger-500/30 bg-danger-50 px-4 py-2.5 text-body-sm text-danger-700 md:px-8">
      <AlertTriangle className="size-4 shrink-0" aria-hidden />
      <span className="flex-1">
        {conexion === "respaldo"
          ? "No pudimos conectar con el servidor de modelos. Mostramos los últimos resultados guardados; las predicciones en vivo no están disponibles."
          : "No pudimos conectar con el servidor de modelos."}
      </span>
      <Boton tam="compacto" onClick={() => qc.invalidateQueries()}>
        <RefreshCw className="size-3.5" aria-hidden /> Reintentar
      </Boton>
    </div>
  );
}

export function AppShell() {
  const ancho = useAncho();
  const modo = ancho >= 1280 ? "completa" : ancho >= 1024 ? "iconos" : "cajon";
  const [cajon, setCajon] = useState(false);
  const [buscador, setBuscador] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setBuscador(true);
      }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
    setCajon(false);
  }, [pathname]);

  return (
    <ProveedorRecorrido>
    <div className="flex min-h-screen bg-surface-100">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-md focus:bg-white focus:px-3 focus:py-2">Saltar al contenido</a>
      {modo !== "cajon" ? <Sidebar modo={modo} /> : <Sidebar modo="cajon" abierto={cajon} cerrar={() => setCajon(false)} />}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar abrirBuscador={() => setBuscador(true)} abrirMenu={() => setCajon(true)} conMenu={modo === "cajon"} />
        <AvisoConexion />
        <main id="contenido" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 md:px-6 md:py-8 xl:px-8">
          <Suspense fallback={<EsqueletoPagina />}>
            <Outlet />
          </Suspense>
        </main>
        <footer className="border-t border-line-200 px-4 py-4 text-center text-caption text-ink-500 md:px-8">{PIE_ACADEMICO}</footer>
      </div>
      <CommandSearch abierto={buscador} cerrar={() => setBuscador(false)} />
    </div>
    </ProveedorRecorrido>
  );
}
