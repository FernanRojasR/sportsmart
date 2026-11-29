import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Download, RefreshCw, ScrollText, X } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/api/hooks";
import type { DetalleAuditoria, FilaAuditoria, ListaAuditoria } from "@/api/tipos";
import { PageHeader } from "@/components/layout/PageHeader";
import { FilaKpi, KpiCard } from "@/components/KpiCard";
import { DataTable, type Columna } from "@/components/DataTable";
import { EmptyState, ErrorState } from "@/components/Avisos";
import { Id, StatusBadge } from "@/components/Insignias";
import { Boton, Entrada, Esqueleto, Panel, Selector, Tarjeta } from "@/components/ui";
import { entero, fechaHora, numero } from "@/lib/format";
import { useParametro } from "@/lib/useParametro";
import { descargarCsv } from "@/lib/csv";

export default function Auditoria() {
  const [modelo, setModelo] = useParametro("modelo");
  const [desde, setDesde] = useParametro("desde");
  const [hasta, setHasta] = useParametro("hasta");
  const [resaltar] = useParametro("resaltar");
  const [abierto, setAbierto] = useState<number | null>(null);
  const q = new URLSearchParams({ limite: "500" });
  if (modelo) q.set("modelo", modelo);
  if (desde) q.set("desde", desde);
  if (hasta) q.set("hasta", hasta);
  const { data, error, isLoading, isFetching, refetch } = useApi<ListaAuditoria>(`/api/auditoria?${q}`, { refrescar: true });
  const idResaltado = Number(resaltar) || null;

  const columnas = useMemo<Columna<FilaAuditoria>[]>(() => [
    { accessorKey: "fecha", header: "Fecha y hora", cell: (c) => <span className="whitespace-nowrap tabular">{fechaHora(c.getValue())}</span> },
    { accessorKey: "modelo", header: "Modelo", cell: (c) => <span className="font-semibold text-ink-900">{c.getValue()}</span> },
    { accessorKey: "version", header: "Versión", cell: (c) => <Id>v{c.getValue()}</Id> },
    { accessorKey: "tipo", header: "Tipo", cell: (c) => <StatusBadge tono={c.getValue() === "Simulación" ? "advertencia" : "neutro"}>{c.getValue()}</StatusBadge> },
    { accessorKey: "entrada_resumen", header: "Entrada", enableSorting: false, cell: (c) => (/^C\d+$/.test(c.getValue()) ? <Link to={`/clientes/${c.getValue()}`} onClick={(e) => e.stopPropagation()} className="text-primary-700 hover:underline"><Id>{c.getValue()}</Id></Link> : <span className="block max-w-64 truncate" title={c.getValue()}>«{c.getValue()}»</span>) },
    { accessorKey: "resultado_resumen", header: "Resultado", enableSorting: false, cell: (c) => <span className="text-ink-900">{c.getValue()}</span> },
    { accessorKey: "ms", header: "ms", meta: { derecha: true }, cell: (c) => numero(c.getValue(), 1) },
    { id: "ver", header: "", enableSorting: false, cell: (c) => <button onClick={(e) => { e.stopPropagation(); setAbierto(c.row.original.id); }} aria-label={`Ver detalle del registro ${c.row.original.id}`} className="rounded p-1 text-ink-500 hover:bg-primary-50 hover:text-primary-700"><ChevronRight className="size-4" aria-hidden /></button> },
  ], []);

  const exportar = () => {
    if (!data) return;
    descargarCsv("auditoria_predicciones", ["id", "fecha", "modelo", "version", "tipo", "entrada", "resultado", "ms"], data.filas.map((f) => [f.id, f.fecha, f.modelo, f.version, f.tipo, f.entrada_resumen, f.resultado_resumen, f.ms]));
    toast.success(`Se exportaron ${entero(data.filas.length)} registros`);
  };

  return (
    <>
      <PageHeader
        titulo="Auditoría de predicciones"
        pregunta="¿Qué predicciones se hicieron, cuándo y con qué versión?"
        acciones={
          <>
            <Boton onClick={() => refetch()} cargando={isFetching && !isLoading}><RefreshCw className="size-4" aria-hidden /> Actualizar</Boton>
            <Boton onClick={exportar} disabled={!data?.filas.length}><Download className="size-4" aria-hidden /> Exportar CSV</Boton>
          </>
        }
      />
      <FilaKpi className="lg:grid-cols-3">
        <KpiCard cargando={isLoading} etiqueta="Predicciones hoy" valor={entero(data?.hoy ?? 0)} contexto="Hora de Lima" />
        <KpiCard cargando={isLoading} etiqueta="Total registradas" valor={entero(data?.total ?? 0)} contexto="Desde que se inició la API" />
        <KpiCard cargando={isLoading} etiqueta="Tiempo medio de respuesta" valor={data?.ms_medio != null ? `${numero(data.ms_medio, 1)} ms` : "—"} contexto="Cálculo del modelo, sin red" />
      </FilaKpi>

      <Tarjeta className="mt-6 p-6">
        {error ? <ErrorState error={error} reintentar={refetch} /> : (
          <DataTable
            etiqueta="Registro de predicciones"
            datos={data?.filas ?? []}
            columnas={columnas}
            cargando={isLoading}
            claveFila={(f) => String(f.id)}
            resaltar={(f) => f.id === idResaltado}
            alClicFila={(f) => setAbierto(f.id)}
            ordenInicial={[{ id: "fecha", desc: true }]}
            filtros={
              <>
                <Selector etiqueta="Modelo" value={modelo} alCambiar={(v) => setModelo(v || null)} opciones={[{ valor: "", texto: "Todos los modelos" }, ...(data?.modelos ?? ["Abandono", "Textos"]).map((m) => ({ valor: m, texto: m }))]} />
                <label className="flex items-center gap-2 text-body-sm text-ink-500">Desde <Entrada type="date" value={desde} onChange={(e) => setDesde(e.target.value || null)} className="h-9" /></label>
                <label className="flex items-center gap-2 text-body-sm text-ink-500">Hasta <Entrada type="date" value={hasta} onChange={(e) => setHasta(e.target.value || null)} className="h-9" /></label>
                {modelo || desde || hasta ? <Boton variante="fantasma" tam="compacto" onClick={() => { setModelo(null); setDesde(null); setHasta(null); }}><X className="size-3.5" aria-hidden /> Limpiar</Boton> : null}
              </>
            }
            vacio={
              <EmptyState
                icono={<ScrollText className="size-10" aria-hidden />}
                titulo={modelo || desde || hasta ? "Ningún registro cumple estos filtros" : "Todavía no hay predicciones registradas"}
                descripcion={modelo || desde || hasta ? "Cambia o limpia los filtros." : "Abre una ficha 360° o analiza un comentario: cada predicción queda registrada aquí."}
                accion={!(modelo || desde || hasta) ? <Link to="/opiniones" className="text-body-sm font-medium text-primary-700 hover:underline">Analizar un comentario</Link> : undefined}
              />
            }
          />
        )}
      </Tarjeta>
      <Detalle id={abierto} cerrar={() => setAbierto(null)} />
    </>
  );
}

function Detalle({ id, cerrar }: { id: number | null; cerrar: () => void }) {
  const { data, isLoading, error } = useApi<DetalleAuditoria>(id ? `/api/auditoria/${id}` : null);
  return (
    <Panel abierto={id !== null} cerrar={cerrar} titulo={`Registro n.° ${id ?? ""}`}>
      {isLoading ? <Esqueleto className="h-96 w-full" /> : error ? <ErrorState error={error} /> : data ? (
        <div className="space-y-5">
          <dl className="grid grid-cols-2 gap-4 text-body-sm">
            <div><dt className="text-caption text-ink-500">Fecha y hora</dt><dd className="font-semibold text-ink-900 tabular">{fechaHora(data.fecha)}</dd></div>
            <div><dt className="text-caption text-ink-500">Modelo</dt><dd className="font-semibold text-ink-900">{data.modelo} <Id className="text-ink-500">v{data.version}</Id></dd></div>
            <div><dt className="text-caption text-ink-500">Tipo</dt><dd className="text-ink-900">{data.tipo}</dd></div>
            <div><dt className="text-caption text-ink-500">Tiempo de respuesta</dt><dd className="text-ink-900 tabular">{numero(data.ms, 1)} ms</dd></div>
            <div className="col-span-2"><dt className="text-caption text-ink-500">Resultado</dt><dd className="font-semibold text-ink-900">{data.resultado_resumen}</dd></div>
          </dl>
          {[{ t: "Entrada", v: data.entrada }, { t: "Salida", v: data.salida }].map((b) => (
            <div key={b.t}>
              <p className="mb-1.5 text-body-sm font-semibold text-ink-900">{b.t}</p>
              <pre className="max-h-80 overflow-auto rounded-md border border-line-200 bg-surface-50 p-3 font-mono text-[12px] leading-5 text-ink-700">{JSON.stringify(b.v, null, 2)}</pre>
            </div>
          ))}
        </div>
      ) : null}
    </Panel>
  );
}
