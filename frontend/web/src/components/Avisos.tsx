import { useState, type ReactNode } from "react";
import { AlertTriangle, ChevronRight, Lightbulb, RefreshCw, SearchX } from "lucide-react";
import { cn } from "@/lib/cn";
import { Boton, Esqueleto } from "./ui";
import type { ApiError } from "@/api/client";

/** Recomendación de negocio. Máximo una por pantalla (§5.1). */
export function InsightCallout({ titulo, children, className }: { titulo?: string; children: ReactNode; className?: string }) {
  return (
    <div role="note" className={cn("flex gap-3 rounded-lg border border-accent-500/25 bg-accent-50 px-5 py-4", className)}>
      <Lightbulb className="mt-0.5 size-5 shrink-0 text-accent-700" aria-hidden />
      <div className="text-body text-ink-900">
        {titulo ? <p className="font-semibold">{titulo}</p> : null}
        <div className={titulo ? "mt-0.5 text-ink-700" : undefined}>{children}</div>
      </div>
    </div>
  );
}

/** "Cómo se calculó": cerrado por defecto. */
export function MethodNote({ children, resumen, className }: { children: ReactNode; resumen?: ReactNode; className?: string }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div className={cn("text-caption text-ink-500", className)}>
      <button onClick={() => setAbierto((a) => !a)} aria-expanded={abierto} className="inline-flex items-center gap-1 font-semibold text-primary-700 hover:underline">
        <ChevronRight className={cn("size-3.5 transition-transform duration-200", abierto && "rotate-90")} aria-hidden />
        Cómo se calculó
      </button>
      {resumen && !abierto ? <span className="ml-2">{resumen}</span> : null}
      {abierto ? <div className="mt-2 max-w-prose space-y-1.5 rounded-md border border-line-200 bg-white p-4 text-body-sm text-ink-700">{children}</div> : null}
    </div>
  );
}

export function EmptyState({ titulo, descripcion, accion, icono }: { titulo: string; descripcion?: ReactNode; accion?: ReactNode; icono?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="text-ink-400">{icono ?? <SearchX className="size-10" aria-hidden />}</div>
      <p className="mt-3 text-h3 font-semibold text-ink-900">{titulo}</p>
      {descripcion ? <p className="mt-1 max-w-md text-body-sm text-ink-500">{descripcion}</p> : null}
      {accion ? <div className="mt-4">{accion}</div> : null}
    </div>
  );
}

export function ErrorState({ error, reintentar, titulo }: { error: ApiError | Error | null; reintentar?: () => void; titulo?: string }) {
  const [ver, setVer] = useState(false);
  const detalle = error && "detalle" in error ? (error as ApiError).detalle : undefined;
  return (
    <div role="alert" className="rounded-lg border border-danger-500/30 bg-danger-50 px-5 py-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-danger-700" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-danger-700">{titulo ?? "No pudimos cargar esta información"}</p>
          <p className="mt-0.5 text-body-sm text-ink-700">{error?.message ?? "Intenta nuevamente en unos segundos."}</p>
          {detalle && detalle !== error?.message ? (
            <button onClick={() => setVer((v) => !v)} className="mt-1 text-caption text-ink-500 underline">
              {ver ? "Ocultar detalle técnico" : "Ver detalle técnico"}
            </button>
          ) : null}
          {ver ? <pre className="mt-2 overflow-auto rounded bg-white p-2 text-caption">{detalle}</pre> : null}
        </div>
        {reintentar ? (
          <Boton tam="compacto" onClick={reintentar}>
            <RefreshCw className="size-3.5" aria-hidden /> Reintentar
          </Boton>
        ) : null}
      </div>
    </div>
  );
}

/** Esqueleto con la forma de una página típica: fila de KPI + gráfico + panel. */
export function EsqueletoPagina() {
  return (
    <div aria-busy="true" aria-label="Cargando" className="space-y-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((k) => <Esqueleto key={k} className="h-32 rounded-lg" />)}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Esqueleto className="h-80 rounded-lg lg:col-span-8" />
        <Esqueleto className="h-80 rounded-lg lg:col-span-4" />
      </div>
      <Esqueleto className="h-64 rounded-lg" />
    </div>
  );
}
