import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { Ayuda, Esqueleto } from "./ui";

interface Props {
  etiqueta: string;
  valor: ReactNode;
  contexto?: ReactNode;
  delta?: { texto: string; positivo: boolean; bueno?: boolean };
  ayuda?: string;
  enlace?: string;
  acento?: string;
  cargando?: boolean;
  className?: string;
}

/** Una idea por tarjeta: etiqueta, cifra protagonista, variación y contexto (§5.1). */
export function KpiCard({ etiqueta, valor, contexto, delta, ayuda, enlace, acento, cargando, className }: Props) {
  const contenido = (
    <>
      {acento ? <span aria-hidden className="absolute inset-x-0 top-0 h-1 rounded-t-lg" style={{ background: acento }} /> : null}
      <div className="flex items-center text-overline overline text-ink-500">
        {ayuda ? <Ayuda texto={ayuda}>{etiqueta}</Ayuda> : etiqueta}
      </div>
      {cargando ? (
        <Esqueleto className="mt-3 h-8 w-32" />
      ) : (
        <div className="mt-2 text-kpi font-bold text-ink-900 tabular">{valor}</div>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-1 text-caption text-ink-500">
        {delta && !cargando ? (
          <span className={cn("inline-flex items-center gap-0.5 font-semibold", (delta.bueno ?? delta.positivo) ? "text-success-700" : "text-danger-700")}>
            {delta.positivo ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />}
            {delta.texto}
          </span>
        ) : null}
        {cargando ? <Esqueleto className="h-3 w-24" /> : contexto}
      </div>
    </>
  );
  const clases = cn("relative flex min-h-32 flex-col rounded-lg border border-line-200 bg-white p-5 shadow-sm", className);
  if (enlace)
    return (
      <Link to={enlace} className={cn(clases, "transition-shadow duration-[120ms] hover:shadow-md")}>
        {contenido}
      </Link>
    );
  return <div className={clases}>{contenido}</div>;
}

export function FilaKpi({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4", className)}>{children}</div>;
}
