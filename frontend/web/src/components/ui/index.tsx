/** Primitivas de interfaz con los tokens de la guía (§5). Equivalentes a los de shadcn/ui, sin dependencias extra. */
import { createPortal } from "react-dom";
import { forwardRef, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Info, Loader2, X } from "lucide-react";
import { cn } from "@/lib/cn";

// ------------------------------------------------------------------ Botón

type Variante = "primario" | "secundario" | "fantasma";
interface BotonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tam?: "compacto" | "normal" | "grande";
  cargando?: boolean;
  textoCargando?: string;
}

const VARIANTES: Record<Variante, string> = {
  primario: "bg-primary-700 text-white hover:bg-primary-900 disabled:hover:bg-primary-700",
  secundario: "border border-line-300 bg-white text-ink-900 hover:bg-surface-100",
  fantasma: "text-primary-700 hover:bg-primary-50",
};
const TAMANOS = { compacto: "h-8 px-3 text-body-sm", normal: "h-9 px-4 text-body-sm", grande: "h-11 px-5 text-body" };

export const Boton = forwardRef<HTMLButtonElement, BotonProps>(function Boton({ variante = "secundario", tam = "normal", cargando, textoCargando, className, children, disabled, ...p }, ref) {
  return (
    <button
      ref={ref}
      className={cn("inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap transition-colors duration-[120ms] ease-out disabled:cursor-not-allowed disabled:opacity-50", VARIANTES[variante], TAMANOS[tam], className)}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      {...p}
    >
      {cargando ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
      {cargando && textoCargando ? textoCargando : children}
    </button>
  );
});

// ------------------------------------------------------------------ Tarjeta

export function Tarjeta({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-lg border border-line-200 bg-white shadow-sm", className)} {...p} />;
}

export function TituloTarjeta({ titulo, subtitulo, acciones, id }: { titulo: ReactNode; subtitulo?: ReactNode; acciones?: ReactNode; id?: string }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h3 id={id} className="text-h3 font-semibold text-ink-900">{titulo}</h3>
        {subtitulo ? <p className="mt-0.5 text-caption text-ink-500">{subtitulo}</p> : null}
      </div>
      {acciones ? <div className="flex shrink-0 items-center gap-2">{acciones}</div> : null}
    </div>
  );
}

// ------------------------------------------------------------------ Formularios

export function Campo({ etiqueta, ayuda, error, children, htmlFor }: { etiqueta: string; ayuda?: ReactNode; error?: string | null; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-body-sm font-semibold text-ink-900">{etiqueta}</label>
      {children}
      {error ? <p className="text-caption text-danger-700">{error}</p> : ayuda ? <p className="text-caption text-ink-500">{ayuda}</p> : null}
    </div>
  );
}

const CONTROL = "rounded-sm border border-line-300 bg-white text-body-sm text-ink-900 placeholder:text-ink-400 transition-shadow duration-[120ms] focus-visible:border-primary-600";

export const Entrada = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Entrada({ className, ...p }, ref) {
  return <input ref={ref} className={cn(CONTROL, "h-10 px-3", className)} {...p} />;
});

export const AreaTexto = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function AreaTexto({ className, ...p }, ref) {
  return <textarea ref={ref} className={cn(CONTROL, "min-h-28 resize-y p-3 leading-6", className)} {...p} />;
});

interface SelectorProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "onChange"> {
  opciones: { valor: string; texto: string }[];
  alCambiar: (v: string) => void;
  etiqueta: string;
  etiquetaVisible?: boolean;
}

export function Selector({ opciones, alCambiar, etiqueta, etiquetaVisible = false, className, ...p }: SelectorProps) {
  const id = useId();
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <label htmlFor={id} className={etiquetaVisible ? "text-body-sm text-ink-500" : "sr-only"}>{etiqueta}</label>
      <select id={id} onChange={(e) => alCambiar(e.target.value)} className={cn(CONTROL, "h-9 min-w-0 cursor-pointer rounded-md pr-8 pl-3")} {...p}>
        {opciones.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
      </select>
    </div>
  );
}

/** Grupo de opciones excluyentes (ToggleGroup). */
export function Segmentado<T extends string | number>({ opciones, valor, alCambiar, etiqueta, tam = "normal" }: { opciones: { valor: T; texto: ReactNode }[]; valor: T; alCambiar: (v: T) => void; etiqueta: string; tam?: "normal" | "compacto" }) {
  return (
    <div role="radiogroup" aria-label={etiqueta} className="inline-flex rounded-md border border-line-300 bg-white p-0.5">
      {opciones.map((o) => {
        const activo = o.valor === valor;
        return (
          <button
            key={String(o.valor)}
            role="radio"
            aria-checked={activo}
            onClick={() => alCambiar(o.valor)}
            className={cn("rounded-[8px] font-medium tabular transition-colors duration-[120ms]", tam === "compacto" ? "h-7 px-2.5 text-caption" : "h-8 px-3 text-body-sm", activo ? "bg-primary-700 text-white" : "text-ink-700 hover:bg-surface-100")}
          >
            {o.texto}
          </button>
        );
      })}
    </div>
  );
}

export function Deslizador({ etiqueta, valor, min, max, paso, alCambiar, formato, className }: { etiqueta: string; valor: number; min: number; max: number; paso: number; alCambiar: (v: number) => void; formato: (v: number) => string; className?: string }) {
  const id = useId();
  const pct = ((valor - min) / (max - min)) * 100;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-body-sm text-ink-700">{etiqueta}</label>
        <span className="text-body-sm font-semibold text-ink-900 tabular">{formato(valor)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={paso}
        value={valor}
        onChange={(e) => alCambiar(Number(e.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-full accent-primary-700"
        style={{ background: `linear-gradient(to right, var(--color-primary-600) ${pct}%, var(--color-line-200) ${pct}%)` }}
      />
    </div>
  );
}

// ------------------------------------------------------------------ Pestañas

export function Pestanas<T extends string>({ pestanas, activa, alCambiar, etiqueta }: { pestanas: { id: T; texto: string }[]; activa: T; alCambiar: (id: T) => void; etiqueta: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const teclado = (e: React.KeyboardEvent, i: number) => {
    const n = e.key === "ArrowRight" ? (i + 1) % pestanas.length : e.key === "ArrowLeft" ? (i - 1 + pestanas.length) % pestanas.length : -1;
    if (n >= 0) {
      e.preventDefault();
      alCambiar(pestanas[n].id);
      refs.current[n]?.focus();
    }
  };
  return (
    <div role="tablist" aria-label={etiqueta} className="flex gap-1 border-b border-line-200">
      {pestanas.map((p, i) => {
        const activo = p.id === activa;
        return (
          <button
            key={p.id}
            ref={(el) => { refs.current[i] = el; }}
            role="tab"
            id={`tab-${p.id}`}
            aria-selected={activo}
            aria-controls={`panel-${p.id}`}
            tabIndex={activo ? 0 : -1}
            onClick={() => alCambiar(p.id)}
            onKeyDown={(e) => teclado(e, i)}
            className={cn("-mb-px border-b-2 px-3 pt-1 pb-2.5 text-body-sm font-medium transition-colors duration-[120ms]", activo ? "border-primary-600 text-primary-700" : "border-transparent text-ink-500 hover:text-ink-900")}
          >
            {p.texto}
          </button>
        );
      })}
    </div>
  );
}

export function PanelPestana({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  return <div role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} className={className}>{children}</div>;
}

// ------------------------------------------------------------------ Tooltip de definición

export function Ayuda({ texto, children, className }: { texto: string; children?: ReactNode; className?: string }) {
  const [abierto, setAbierto] = useState(false);
  const id = useId();
  return (
    <span className={cn("relative inline-flex items-center", className)} onMouseEnter={() => setAbierto(true)} onMouseLeave={() => setAbierto(false)}>
      {children}
      <button type="button" aria-describedby={id} aria-label="Ver definición" onFocus={() => setAbierto(true)} onBlur={() => setAbierto(false)} className="ml-1 inline-flex text-ink-500 hover:text-primary-700">
        <Info className="size-3.5" aria-hidden />
      </button>
      <span
        role="tooltip"
        id={id}
        className={cn("pointer-events-none absolute top-full left-1/2 z-40 mt-2 w-64 -translate-x-1/2 rounded-md border border-line-200 bg-white px-3 py-2 text-left text-caption font-normal tracking-normal normal-case text-ink-700 shadow-md transition-opacity duration-[120ms]", abierto ? "opacity-100" : "opacity-0")}
      >
        {texto}
      </span>
    </span>
  );
}

// ------------------------------------------------------------------ Esqueleto

export function Esqueleto({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-md bg-line-200/60", className)} />;
}

// ------------------------------------------------------------------ Diálogo y panel lateral

function useEscape(abierto: boolean, cerrar: () => void) {
  useEffect(() => {
    if (!abierto) return;
    const f = (e: KeyboardEvent) => e.key === "Escape" && cerrar();
    window.addEventListener("keydown", f);
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", f);
      document.body.style.overflow = previo;
    };
  }, [abierto, cerrar]);
}

export function Dialogo({ abierto, cerrar, etiqueta, children, className }: { abierto: boolean; cerrar: () => void; etiqueta: string; children: ReactNode; className?: string }) {
  useEscape(abierto, cerrar);
  if (!abierto) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink-900/30 px-4 pt-[12vh]" onMouseDown={(e) => e.target === e.currentTarget && cerrar()}>
      <div role="dialog" aria-modal="true" aria-label={etiqueta} className={cn("w-full max-w-xl overflow-hidden rounded-lg bg-white shadow-lg", className)}>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Panel({ abierto, cerrar, titulo, children }: { abierto: boolean; cerrar: () => void; titulo: string; children: ReactNode }) {
  useEscape(abierto, cerrar);
  if (!abierto) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 bg-ink-900/30" onMouseDown={(e) => e.target === e.currentTarget && cerrar()}>
      <aside role="dialog" aria-modal="true" aria-label={titulo} className="absolute top-0 right-0 flex h-full w-full max-w-xl flex-col bg-white shadow-lg">
        <header className="flex items-center justify-between border-b border-line-200 px-6 py-4">
          <h2 className="text-h2 font-semibold">{titulo}</h2>
          <Boton variante="fantasma" tam="compacto" onClick={cerrar} aria-label="Cerrar panel" autoFocus>
            <X className="size-4" aria-hidden />
          </Boton>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </aside>
    </div>,
    document.body,
  );
}
