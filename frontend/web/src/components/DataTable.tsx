import { useMemo, useState, type ReactNode } from "react";
import { flexRender, getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, useReactTable, type ColumnDef, type SortingState } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { entero } from "@/lib/format";
import { Boton, Entrada, Esqueleto, Selector } from "./ui";
import { EmptyState } from "./Avisos";

export type Columna<T> = ColumnDef<T, any> & { meta?: { derecha?: boolean; ancho?: string } };

interface Servidor {
  total: number;
  pagina: number;
  tam: number;
  alPagina: (p: number) => void;
  alTam: (t: number) => void;
  orden?: SortingState;
  alOrden?: (s: SortingState) => void;
}

interface Props<T> {
  datos: T[];
  columnas: Columna<T>[];
  etiqueta: string;
  buscar?: { placeholder: string; valor?: string; alCambiar?: (v: string) => void };
  filtros?: ReactNode;
  alClicFila?: (fila: T) => void;
  claveFila?: (fila: T) => string;
  resaltar?: (fila: T) => boolean;
  cargando?: boolean;
  vacio?: ReactNode;
  tamInicial?: number;
  servidor?: Servidor;
  ordenInicial?: SortingState;
}

/** Tabla con orden por columna, paginación 10/25/50 y búsqueda (§5.1). Admite paginación del servidor. */
export function DataTable<T>({ datos, columnas, etiqueta, buscar, filtros, alClicFila, claveFila, resaltar, cargando, vacio, tamInicial = 10, servidor, ordenInicial = [] }: Props<T>) {
  const [orden, setOrden] = useState<SortingState>(ordenInicial);
  const [filtro, setFiltro] = useState("");
  const [pag, setPag] = useState({ pageIndex: 0, pageSize: tamInicial });
  const controladoBusqueda = buscar?.alCambiar !== undefined;

  const tabla = useReactTable({
    data: datos,
    columns: columnas,
    state: servidor ? { sorting: servidor.orden ?? [], pagination: { pageIndex: servidor.pagina - 1, pageSize: servidor.tam } } : { sorting: orden, globalFilter: filtro, pagination: pag },
    manualPagination: Boolean(servidor),
    manualSorting: Boolean(servidor && servidor.alOrden),
    pageCount: servidor ? Math.max(1, Math.ceil(servidor.total / servidor.tam)) : undefined,
    onSortingChange: (u) => {
      const s = typeof u === "function" ? u(servidor ? servidor.orden ?? [] : orden) : u;
      if (servidor?.alOrden) servidor.alOrden(s);
      else setOrden(s);
    },
    onGlobalFilterChange: setFiltro,
    onPaginationChange: (u) => {
      if (servidor) return;
      setPag((p) => (typeof u === "function" ? u(p) : u));
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: servidor ? undefined : getPaginationRowModel(),
    autoResetPageIndex: true,
  });

  const total = servidor ? servidor.total : tabla.getFilteredRowModel().rows.length;
  const pagina = servidor ? servidor.pagina - 1 : pag.pageIndex;
  const tam = servidor ? servidor.tam : pag.pageSize;
  const paginas = Math.max(1, Math.ceil(total / tam));
  const filas = tabla.getRowModel().rows;
  const desde = total === 0 ? 0 : pagina * tam + 1;
  const hasta = Math.min(total, (pagina + 1) * tam);

  const irA = (p: number) => (servidor ? servidor.alPagina(p + 1) : setPag((x) => ({ ...x, pageIndex: p })));
  const cambiarTam = (t: number) => (servidor ? servidor.alTam(t) : setPag({ pageIndex: 0, pageSize: t }));
  const esqueleto = useMemo(() => Array.from({ length: Math.min(tam, 8) }), [tam]);

  return (
    <div className="min-w-0">
      {buscar || filtros ? (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          {filtros}
          {buscar ? (
            <div className="relative ml-auto w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
              <Entrada
                type="search"
                aria-label={buscar.placeholder}
                placeholder={buscar.placeholder}
                value={controladoBusqueda ? buscar.valor : filtro}
                onChange={(e) => (controladoBusqueda ? buscar.alCambiar!(e.target.value) : setFiltro(e.target.value))}
                className="h-9 w-full pl-9"
              />
            </div>
          ) : null}
        </div>
      ) : null}
      <div className="overflow-x-auto rounded-md border border-line-200">
        <table className="w-full border-collapse text-body-sm" aria-label={etiqueta}>
          <thead className="bg-surface-100">
            {tabla.getHeaderGroups().map((g) => (
              <tr key={g.id}>
                {g.headers.map((h) => {
                  const meta = (h.column.columnDef as Columna<T>).meta;
                  const ord = h.column.getIsSorted();
                  const puede = h.column.getCanSort();
                  return (
                    <th key={h.id} scope="col" style={{ width: meta?.ancho }} aria-sort={ord === "asc" ? "ascending" : ord === "desc" ? "descending" : undefined} className={cn("h-10 px-3 text-overline rotulo whitespace-nowrap text-ink-500", meta?.derecha ? "text-right" : "text-left")}>
                      {puede ? (
                        <button onClick={h.column.getToggleSortingHandler()} className={cn("rotulo inline-flex items-center gap-1 hover:text-ink-900", meta?.derecha && "flex-row-reverse")}>
                          {flexRender(h.column.columnDef.header, h.getContext())}
                          {ord === "asc" ? <ArrowUp className="size-3" aria-hidden /> : ord === "desc" ? <ArrowDown className="size-3" aria-hidden /> : <ArrowUpDown className="size-3 opacity-40" aria-hidden />}
                        </button>
                      ) : (
                        flexRender(h.column.columnDef.header, h.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {cargando
              ? esqueleto.map((_, k) => (
                  <tr key={k} className="h-11 border-t border-line-200">
                    {columnas.map((_, j) => <td key={j} className="px-3"><Esqueleto className="h-4 w-full max-w-28" /></td>)}
                  </tr>
                ))
              : filas.map((r) => (
                  <tr
                    key={claveFila ? claveFila(r.original) : r.id}
                    onClick={alClicFila ? () => alClicFila(r.original) : undefined}
                    className={cn("h-11 border-t border-line-200 transition-colors duration-[120ms] hover:bg-surface-100", alClicFila && "cursor-pointer", resaltar?.(r.original) && "animate-resaltar")}
                  >
                    {r.getVisibleCells().map((c) => {
                      const meta = (c.column.columnDef as Columna<T>).meta;
                      return <td key={c.id} className={cn("px-3 py-2 align-middle text-ink-700", meta?.derecha && "text-right tabular")}>{flexRender(c.column.columnDef.cell, c.getContext())}</td>;
                    })}
                  </tr>
                ))}
          </tbody>
        </table>
        {!cargando && filas.length === 0 ? vacio ?? <EmptyState titulo="Ningún registro cumple estos filtros" descripcion="Prueba con otros filtros o limpia la búsqueda." /> : null}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-caption text-ink-500">
        <span className="tabular">{total === 0 ? "Sin resultados" : `${entero(desde)}–${entero(hasta)} de ${entero(total)}`}</span>
        <div className="flex items-center gap-2">
          <Selector etiqueta="Filas por página" opciones={[10, 25, 50].map((n) => ({ valor: String(n), texto: `${n} por página` }))} value={String(tam)} alCambiar={(v) => cambiarTam(Number(v))} />
          <Boton tam="compacto" aria-label="Página anterior" disabled={pagina <= 0} onClick={() => irA(pagina - 1)}>
            <ChevronLeft className="size-4" aria-hidden />
          </Boton>
          <span className="tabular">{entero(pagina + 1)} / {entero(paginas)}</span>
          <Boton tam="compacto" aria-label="Página siguiente" disabled={pagina >= paginas - 1} onClick={() => irA(pagina + 1)}>
            <ChevronRight className="size-4" aria-hidden />
          </Boton>
        </div>
      </div>
    </div>
  );
}
