import { useLocation } from "react-router-dom";
import { ChevronRight, Menu, Search } from "lucide-react";
import { migas } from "@/lib/rutas";
import { fecha } from "@/lib/format";
import { FECHA_CORTE } from "@/lib/umbrales";
import { useMeta } from "@/api/hooks";
import { Ayuda } from "../ui";

export function Topbar({ abrirBuscador, abrirMenu, conMenu }: { abrirBuscador: () => void; abrirMenu: () => void; conMenu: boolean }) {
  const { pathname } = useLocation();
  const meta = useMeta();
  const m = migas(pathname);
  const esMac = typeof navigator !== "undefined" && /Mac/i.test(navigator.platform);
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-4 border-b border-line-200 bg-white/95 px-4 backdrop-blur md:px-6 xl:px-8">
      {conMenu ? (
        <button onClick={abrirMenu} aria-label="Abrir menú" className="rounded-md p-2 text-ink-700 hover:bg-surface-100">
          <Menu className="size-5" aria-hidden />
        </button>
      ) : null}
      <nav aria-label="Ruta de navegación" className="hidden min-w-0 items-center gap-1.5 text-body-sm md:flex">
        {m.map((x, i) => (
          <span key={x} className="flex items-center gap-1.5 truncate">
            {i > 0 ? <ChevronRight className="size-3.5 text-ink-400" aria-hidden /> : null}
            <span className={i === m.length - 1 ? "font-semibold text-ink-900" : "text-ink-500"}>{x}</span>
          </span>
        ))}
      </nav>
      <button
        onClick={abrirBuscador}
        className="mx-auto flex h-9 w-full max-w-sm items-center gap-2 rounded-md border border-line-300 bg-surface-50 px-3 text-left text-body-sm text-ink-500 transition-colors duration-[120ms] hover:border-primary-300 hover:bg-white"
        aria-keyshortcuts="Control+K"
      >
        <Search className="size-4 shrink-0" aria-hidden />
        <span className="flex-1 truncate">Buscar cliente: C00112</span>
        <kbd className="hidden rounded border border-line-200 bg-white px-1.5 py-0.5 font-sans text-[11px] font-semibold text-ink-500 sm:inline">{esMac ? "⌘" : "Ctrl"} K</kbd>
      </button>
      <div className="hidden shrink-0 items-center gap-3 text-caption text-ink-500 xl:flex">
        <span className="tabular">Datos al {fecha(meta.data?.fecha_corte ?? FECHA_CORTE)}</span>
        <span aria-hidden className="text-line-300">|</span>
        <span className="font-mono">Modelos v{meta.data?.version_modelos ?? "1.0"}</span>
        <Ayuda texto="SportSmart Perú es una empresa ficticia. Los datos fueron generados para el curso de Minería de Datos.">
          <span className="rounded-full bg-warning-50 px-2.5 py-0.5 font-semibold text-warning-700">Datos simulados</span>
        </Ayuda>
      </div>
    </header>
  );
}
