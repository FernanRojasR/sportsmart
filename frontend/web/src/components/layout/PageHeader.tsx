import { useEffect, type ReactNode } from "react";

/** Título de la página + pregunta de negocio + acciones (máximo 2 botones). Actualiza el título del documento. */
export function PageHeader({ titulo, pregunta, acciones, children }: { titulo: string; pregunta?: ReactNode; acciones?: ReactNode; children?: ReactNode }) {
  useEffect(() => {
    document.title = `${titulo} · SportSmart Analytics`;
  }, [titulo]);
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-h1 font-bold tracking-tight">{titulo}</h1>
        {pregunta ? <p className="mt-1 max-w-prose text-body text-ink-500">{pregunta}</p> : null}
        {children}
      </div>
      {acciones ? <div className="flex flex-wrap items-center gap-2">{acciones}</div> : null}
    </div>
  );
}

export function Seccion({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={className ?? "mt-8"}>{children}</section>;
}
