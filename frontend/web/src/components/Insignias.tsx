import type { ReactNode } from "react";
import { Check, ChevronDown, ChevronUp, Circle, Minus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { SEGMENTO_COLOR } from "@/charts/theme";

export type Tono = "exito" | "advertencia" | "peligro" | "info" | "neutro";

const TONOS: Record<Tono, string> = {
  exito: "bg-success-50 text-success-700",
  advertencia: "bg-warning-50 text-warning-700",
  peligro: "bg-danger-50 text-danger-700",
  info: "bg-primary-50 text-primary-700",
  neutro: "bg-surface-100 text-ink-700",
};

/** Estado siempre con ícono y texto, nunca solo color (§3.1, §9.2). */
export function StatusBadge({ tono, icono, children, className }: { tono: Tono; icono?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-caption font-semibold whitespace-nowrap", TONOS[tono], className)}>
      {icono}
      {children}
    </span>
  );
}

const i = "size-3.5";

export const Cumple = ({ cumple }: { cumple: boolean }) =>
  cumple ? <StatusBadge tono="exito" icono={<Check className={i} aria-hidden />}>Cumple</StatusBadge> : <StatusBadge tono="peligro" icono={<X className={i} aria-hidden />}>No cumple</StatusBadge>;

export function NivelBadge({ nivel }: { nivel: string | null | undefined }) {
  if (nivel === "Alto") return <StatusBadge tono="peligro" icono={<ChevronUp className={i} aria-hidden />}>Alto</StatusBadge>;
  if (nivel === "Medio") return <StatusBadge tono="advertencia" icono={<Circle className="size-2.5 fill-current" aria-hidden />}>Medio</StatusBadge>;
  if (nivel === "Bajo") return <StatusBadge tono="exito" icono={<ChevronDown className={i} aria-hidden />}>Bajo</StatusBadge>;
  return <StatusBadge tono="neutro" icono={<Minus className={i} aria-hidden />}>No aplica</StatusBadge>;
}

export function SentimientoBadge({ sentimiento }: { sentimiento: string | null | undefined }) {
  if (sentimiento === "Positivo") return <StatusBadge tono="exito" icono={<Check className={i} aria-hidden />}>Positivo</StatusBadge>;
  if (sentimiento === "Negativo") return <StatusBadge tono="peligro" icono={<X className={i} aria-hidden />}>Negativo</StatusBadge>;
  if (sentimiento === "Mixto") return <StatusBadge tono="advertencia" icono={<Circle className="size-2.5 fill-current" aria-hidden />}>Mixto</StatusBadge>;
  return <StatusBadge tono="neutro" icono={<Minus className={i} aria-hidden />}>Neutro</StatusBadge>;
}

export function EstadoDrift({ estado }: { estado: string }) {
  if (estado === "Estable") return <StatusBadge tono="exito" icono={<Check className={i} aria-hidden />}>Estable</StatusBadge>;
  if (estado === "Vigilar") return <StatusBadge tono="advertencia" icono={<Circle className="size-2.5 fill-current" aria-hidden />}>Vigilar</StatusBadge>;
  return <StatusBadge tono="peligro" icono={<ChevronUp className={i} aria-hidden />}>Reentrenar</StatusBadge>;
}

export function SegmentBadge({ segmento, className }: { segmento: string | null | undefined; className?: string }) {
  if (!segmento) return <span className={cn("text-body-sm text-ink-500", className)}>Sin compras válidas</span>;
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-body-sm whitespace-nowrap text-ink-900", className)}>
      <span aria-hidden className="size-2.5 rounded-full" style={{ background: SEGMENTO_COLOR[segmento] }} />
      {segmento}
    </span>
  );
}

/** Círculo de 10 px + texto, para drift y metas. */
export function Semaforo({ tono, children }: { tono: Exclude<Tono, "info" | "neutro">; children: ReactNode }) {
  const color = { exito: "bg-success-500", advertencia: "bg-warning-500", peligro: "bg-danger-500" }[tono];
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className={cn("size-2.5 rounded-full", color)} />
      {children}
    </span>
  );
}

export function Id({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("font-mono text-[13px] font-medium", className)}>{children}</span>;
}
