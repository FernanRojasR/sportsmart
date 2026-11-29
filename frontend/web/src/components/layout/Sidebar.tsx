import { NavLink, useLocation } from "react-router-dom";
import { X, Zap } from "lucide-react";
import { cn } from "@/lib/cn";
import { MENU, itemActivo } from "@/lib/rutas";

export function Logo({ compacto }: { compacto?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-primary-700 text-white">
        <Zap className="size-4.5 fill-current" strokeWidth={1.75} />
      </span>
      {!compacto ? (
        <span className="text-[17px] leading-none tracking-tight whitespace-nowrap">
          <span className="font-bold text-ink-900">SportSmart</span> <span className="font-normal text-ink-500">Analytics</span>
        </span>
      ) : (
        <span className="sr-only">SportSmart Analytics</span>
      )}
    </span>
  );
}

interface Props {
  /** "completa" ≥ 1280 px · "iconos" 1024–1279 px · "cajon" < 1024 px */
  modo: "completa" | "iconos" | "cajon";
  abierto?: boolean;
  cerrar?: () => void;
}

export function Sidebar({ modo, abierto, cerrar }: Props) {
  const { pathname } = useLocation();
  const activo = itemActivo(pathname);
  const iconos = modo === "iconos";
  let seccion: string | null = null;

  const nav = (
    <nav aria-label="Navegación principal" className="flex flex-1 flex-col overflow-y-auto px-3 pb-4">
      {MENU.map((m) => {
        const nueva = m.seccion !== seccion && m.seccion !== null && m.seccion !== m.titulo;
        const sola = m.seccion === m.titulo;
        seccion = m.seccion;
        const Icono = m.icono;
        const es = activo?.ruta === m.ruta;
        return (
          <div key={m.ruta}>
            {nueva && !iconos ? <p className="mt-5 mb-1.5 px-3 text-overline overline text-ink-500">{m.seccion}</p> : null}
            {(nueva || sola) && iconos ? <div className="mx-3 my-3 border-t border-line-200" /> : null}
            {sola && !iconos ? <div className="mt-4" /> : null}
            <NavLink
              to={m.ruta}
              end
              onClick={cerrar}
              title={iconos ? m.titulo : undefined}
              aria-current={es ? "page" : undefined}
              className={cn(
                "relative flex h-10 items-center gap-3 rounded-md px-3 text-body-sm font-medium transition-colors duration-[120ms]",
                iconos && "justify-center px-0",
                es ? "bg-primary-50 text-primary-700" : "text-ink-700 hover:bg-surface-100 hover:text-ink-900",
              )}
            >
              {es ? <span aria-hidden className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-full bg-primary-600" /> : null}
              <Icono className={cn("size-[18px] shrink-0", es ? "text-primary-600" : "text-ink-500")} strokeWidth={1.75} aria-hidden />
              {iconos ? <span className="sr-only">{m.titulo}</span> : <span className="truncate">{sola ? m.titulo : m.titulo}</span>}
            </NavLink>
          </div>
        );
      })}
    </nav>
  );

  const pie = !iconos ? (
    <div className="border-t border-line-200 px-6 py-4 text-caption text-ink-500">
      <p className="font-semibold text-ink-700">Proyecto académico</p>
      <p>UNMSM · FISI · Minería de Datos</p>
    </div>
  ) : null;

  if (modo === "cajon") {
    if (!abierto) return null;
    return (
      <div className="fixed inset-0 z-50 bg-ink-900/30 lg:hidden" onMouseDown={(e) => e.target === e.currentTarget && cerrar?.()}>
        <aside className="flex h-full w-[264px] flex-col bg-white shadow-lg">
          <div className="flex h-16 items-center justify-between px-5">
            <Logo />
            <button onClick={cerrar} aria-label="Cerrar menú" className="rounded-md p-1.5 text-ink-500 hover:bg-surface-100">
              <X className="size-5" aria-hidden />
            </button>
          </div>
          {nav}
          {pie}
        </aside>
      </div>
    );
  }

  return (
    <aside className={cn("sticky top-0 flex h-screen shrink-0 flex-col border-r border-line-200 bg-white", iconos ? "w-[72px]" : "w-[248px]")}>
      <div className={cn("flex h-16 shrink-0 items-center", iconos ? "justify-center" : "px-6")}>
        <NavLink to="/" aria-label="Ir al inicio">
          <Logo compacto={iconos} />
        </NavLink>
      </div>
      {nav}
      {pie}
    </aside>
  );
}
