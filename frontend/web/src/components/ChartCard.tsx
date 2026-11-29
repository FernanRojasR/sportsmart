import { createContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ECharts } from "echarts";
import { Download, MoreHorizontal, Table2, BarChart3 } from "lucide-react";
import { cn } from "@/lib/cn";
import { Boton, Tarjeta, TituloTarjeta } from "./ui";

export const ChartCardContexto = createContext<{ registrar: (i: ECharts) => void } | null>(null);

export interface DatosTabla {
  columnas: string[];
  filas: (string | number)[][];
}

interface Props {
  titulo: ReactNode;
  subtitulo?: ReactNode;
  fuente?: ReactNode;
  datos?: DatosTabla;
  acciones?: ReactNode;
  nombreArchivo?: string;
  children: ReactNode;
  className?: string;
}

/** Tarjeta de gráfico: título-conclusión, área del gráfico y pie con la fuente; menú con PNG y tabla de datos (§5.1, §9.2). */
export function ChartCard({ titulo, subtitulo, fuente, datos, acciones, nombreArchivo = "grafico", children, className }: Props) {
  const instancia = useRef<ECharts | null>(null);
  const [menu, setMenu] = useState(false);
  const [verDatos, setVerDatos] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const ctx = useMemo(() => ({ registrar: (i: ECharts) => { instancia.current = i; } }), []);

  useEffect(() => {
    if (!menu) return;
    const f = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setMenu(false);
    const k = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", f);
    document.addEventListener("keydown", k);
    return () => { document.removeEventListener("mousedown", f); document.removeEventListener("keydown", k); };
  }, [menu]);

  const descargar = () => {
    const url = instancia.current?.getDataURL({ type: "png", pixelRatio: 2, backgroundColor: "#ffffff" });
    if (url) {
      const a = document.createElement("a");
      a.href = url; a.download = `${nombreArchivo}.png`; a.click();
    }
    setMenu(false);
  };

  return (
    <ChartCardContexto.Provider value={ctx}>
      <Tarjeta className={cn("flex flex-col p-6", className)}>
        <TituloTarjeta
          titulo={titulo}
          subtitulo={subtitulo}
          acciones={
            <>
              {acciones}
              <div className="relative" ref={menuRef}>
                <Boton variante="fantasma" tam="compacto" aria-label="Opciones del gráfico" aria-expanded={menu} aria-haspopup="menu" onClick={() => setMenu((m) => !m)} className="text-ink-500">
                  <MoreHorizontal className="size-4" aria-hidden />
                </Boton>
                {menu ? (
                  <div role="menu" className="absolute top-full right-0 z-30 mt-1 w-44 rounded-md border border-line-200 bg-white py-1 shadow-md">
                    {!verDatos ? (
                      <button role="menuitem" onClick={descargar} className="flex w-full items-center gap-2 px-3 py-2 text-left text-body-sm text-ink-900 hover:bg-surface-100">
                        <Download className="size-4 text-ink-500" aria-hidden /> Descargar PNG
                      </button>
                    ) : null}
                    {datos ? (
                      <button role="menuitem" onClick={() => { setVerDatos((v) => !v); setMenu(false); }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-body-sm text-ink-900 hover:bg-surface-100">
                        {verDatos ? <BarChart3 className="size-4 text-ink-500" aria-hidden /> : <Table2 className="size-4 text-ink-500" aria-hidden />}
                        {verDatos ? "Ver gráfico" : "Ver datos"}
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </>
          }
        />
        <div className="min-w-0 flex-1">{verDatos && datos ? <TablaDatos datos={datos} /> : children}</div>
        {fuente ? <p className="mt-4 border-t border-line-200 pt-3 text-caption text-ink-500">{fuente}</p> : null}
      </Tarjeta>
    </ChartCardContexto.Provider>
  );
}

function TablaDatos({ datos }: { datos: DatosTabla }) {
  return (
    <div className="max-h-80 overflow-auto rounded-md border border-line-200">
      <table className="w-full text-body-sm">
        <thead className="sticky top-0 bg-surface-100">
          <tr>{datos.columnas.map((c, i) => <th key={c} className={cn("px-3 py-2 text-overline overline text-ink-500", i === 0 ? "text-left" : "text-right")}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {datos.filas.map((f, i) => (
            <tr key={i} className="border-t border-line-200">
              {f.map((v, j) => <td key={j} className={cn("px-3 py-1.5 tabular", j === 0 ? "text-left text-ink-900" : "text-right")}>{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
