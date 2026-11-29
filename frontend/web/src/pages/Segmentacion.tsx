import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { EChartsOption } from "echarts";
import type { SortingState } from "@tanstack/react-table";
import { Download, X } from "lucide-react";
import { toast } from "sonner";
import { apiGet } from "@/api/client";
import { useApi } from "@/api/hooks";
import type { FilaClienteSegmento, Pagina, Segmentos } from "@/api/tipos";
import { PageHeader } from "@/components/layout/PageHeader";
import { ChartCard } from "@/components/ChartCard";
import { DataTable, type Columna } from "@/components/DataTable";
import { EsqueletoPagina, ErrorState, InsightCallout, MethodNote } from "@/components/Avisos";
import { Id, SegmentBadge, StatusBadge } from "@/components/Insignias";
import { Ayuda, Boton, PanelPestana, Pestanas, Selector, Tarjeta, TituloTarjeta } from "@/components/ui";
import { Grafico } from "@/charts/Grafico";
import { COLORS, SEGMENTO_COLOR, filaTooltip } from "@/charts/theme";
import { entero, metrica, numero, pct, soles } from "@/lib/format";
import { ACCION_SEGMENTO, SEGMENTOS, type Segmento } from "@/lib/umbrales";
import { useParametro } from "@/lib/useParametro";
import { descargarCsv } from "@/lib/csv";
import { cn } from "@/lib/cn";

const DESCRIPCION: Record<Segmento, string> = {
  "Alto valor activos": "Compran seguido, gastan más y siguen activos.",
  "Valiosos inactivos": "Compraban seguido y dejaron de hacerlo.",
  "Ocasionales inactivos": "Compraron pocas veces y hace mucho.",
};

export default function Segmentacion() {
  const { data, error, isLoading, refetch } = useApi<Segmentos>("/api/segmentos");
  const cabecera = <PageHeader titulo="Segmentación de clientes" pregunta="¿Qué tipos de clientes tenemos y cuánto valen?" />;
  if (isLoading) return <>{cabecera}<EsqueletoPagina /></>;
  if (error || !data) return <>{cabecera}<ErrorState error={error} reintentar={refetch} /></>;
  return <Contenido d={data} />;
}

function Contenido({ d }: { d: Segmentos }) {
  const [segmento, setSegmento] = useParametro("segmento");
  const [vista, setVista] = useParametro("vista", "clientes");
  const [exportando, setExportando] = useState(false);
  const per = Object.fromEntries(d.perfil_segmentos.map((p) => [p.segmento, p])) as Record<Segmento, Segmentos["perfil_segmentos"][number]>;
  const val = per["Valiosos inactivos"];
  const km = d.comparacion["K-Means RFM (k=3)"];

  const exportar = async () => {
    setExportando(true);
    try {
      const q = new URLSearchParams({ tam: "10000", orden: "monetario" });
      if (segmento) q.set("segmento", segmento);
      const r = await apiGet<Pagina<FilaClienteSegmento>>(`/api/segmentos/clientes?${q}`);
      descargarCsv(`clientes_${segmento ? segmento.toLowerCase().replace(/\s+/g, "_") : "todos"}`, ["cliente_id", "segmento", "dias_sin_comprar", "pedidos", "gasto_total", "clv", "atipico_dbscan"],
        r.filas.map((f) => [f.cliente_id, f.segmento, f.recencia, f.frecuencia, f.monetario, Math.round(f.clv * 100) / 100, f.atipico_dbscan ? "Sí" : "No"]));
      toast.success(`Se exportaron ${entero(r.filas.length)} clientes`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setExportando(false);
    }
  };

  return (
    <>
      <PageHeader
        titulo="Segmentación de clientes"
        pregunta="¿Qué tipos de clientes tenemos y cuánto valen?"
        acciones={<Boton onClick={exportar} cargando={exportando} textoCargando="Exportando…"><Download className="size-4" aria-hidden /> Exportar CSV</Boton>}
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3" role="group" aria-label="Filtrar por segmento">
        {SEGMENTOS.map((s) => {
          const p = per[s];
          const activo = segmento === s;
          return (
            <button
              key={s}
              onClick={() => setSegmento(activo ? null : s)}
              aria-pressed={activo}
              className={cn("relative flex flex-col overflow-hidden rounded-lg border bg-white p-5 text-left shadow-sm transition-shadow duration-[120ms] hover:shadow-md", activo ? "border-primary-600 ring-2 ring-primary-600/25" : "border-line-200")}
            >
              <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: SEGMENTO_COLOR[s] }} />
              <span className="flex items-center gap-2 text-overline rotulo text-ink-500">
                <span aria-hidden className="size-2.5 rounded-full" style={{ background: SEGMENTO_COLOR[s] }} />
                {s}
              </span>
              <span className="mt-2 text-kpi font-bold text-ink-900 tabular">{entero(p.clientes)} <span className="text-body font-normal text-ink-500">clientes</span></span>
              <span className="mt-1 text-body-sm text-ink-700">{DESCRIPCION[s]}</span>
              <span className="mt-3 grid grid-cols-2 gap-3 border-t border-line-200 pt-3 text-caption text-ink-500">
                <span><strong className="block text-body font-semibold text-ink-900 tabular">{pct(p.pct_clientes)}</strong>de los clientes</span>
                <span><strong className="block text-body font-semibold text-ink-900 tabular">{pct(p.pct_ventas)}</strong>de las ventas</span>
              </span>
              <span className="mt-3 text-body-sm font-semibold text-primary-700">Acción: {ACCION_SEGMENTO[s].toLowerCase()}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <MapaClientes d={d} seleccion={segmento as Segmento | ""} className="lg:col-span-7" />
        <Tarjeta className="p-6 lg:col-span-5">
          <TituloTarjeta titulo="Perfil mediano por segmento" subtitulo="Mediana de cada indicador; el gasto incluye todo el historial" />
          <div className="overflow-x-auto">
            <table className="w-full text-body-sm" aria-label="Perfil mediano por segmento">
              <thead>
                <tr className="text-caption text-ink-500">
                  <th className="pb-3 text-left font-semibold"><span className="sr-only">Indicador</span></th>
                  {SEGMENTOS.map((s) => (
                    <th key={s} scope="col" className="pb-3 pl-2 text-right align-bottom font-semibold">
                      <span aria-hidden className="mb-1 ml-auto block h-1 w-6 rounded-full" style={{ background: SEGMENTO_COLOR[s] }} />
                      {s.replace(" activos", "").replace(" inactivos", "")}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {([
                  ["Días sin comprar", (p) => entero(p.recencia)],
                  ["Pedidos", (p) => entero(p.frecuencia)],
                  ["Gasto total", (p) => soles(p.monetario)],
                  ["Ticket promedio", (p) => soles(p.ticket_medio)],
                  ["CLV", (p) => soles(p.clv)],
                  ["Activos (180 días)", (p) => pct(p.activos_180d, 0)],
                ] as [string, (p: Segmentos["perfil_segmentos"][number]) => string][]).map(([n, f]) => (
                  <tr key={n} className="h-11 border-t border-line-200">
                    <th scope="row" className="pr-3 text-left font-normal text-ink-700">{n === "CLV" ? <Ayuda texto="Valor futuro estimado: lo que se espera que el cliente gaste en el futuro, según su margen anual y la retención.">CLV</Ayuda> : n}</th>
                    {SEGMENTOS.map((s) => <td key={s} className={cn("text-right font-semibold tabular", segmento === s ? "text-primary-700" : "text-ink-900")}>{f(per[s])}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Tarjeta>
      </div>

      <InsightCallout className="mt-6">
        Los <strong>Valiosos inactivos</strong> generaron el {pct(val.pct_ventas)} de las ventas y llevan una mediana de {entero(val.recencia)} días sin comprar: son la mayor oportunidad de reactivación.
      </InsightCallout>

      <Tarjeta className="mt-6 p-6">
        <Pestanas etiqueta="Vistas de segmentación" activa={vista as "clientes" | "metodos"} alCambiar={(v) => setVista(v)} pestanas={[{ id: "clientes", texto: "Clientes del segmento" }, { id: "metodos", texto: "Comparar métodos" }]} />
        <div className="pt-5">
          {vista === "metodos" ? (
            <PanelPestana id="metodos"><CompararMetodos d={d} /></PanelPestana>
          ) : (
            <PanelPestana id="clientes"><TablaClientes segmento={segmento} setSegmento={setSegmento} /></PanelPestana>
          )}
        </div>
      </Tarjeta>

      <MethodNote className="mt-6" resumen={`K-Means sobre RFM (k = 3, silhouette ${metrica(km.silhouette)}) · DBSCAN para atípicos`}>
        <p>Se agruparon los {entero(d.clientes)} compradores con K-Means sobre recencia, frecuencia y monto (RFM), transformados con logaritmo y escalados. Se eligió k = 3 por silhouette ({metrica(km.silhouette)}, meta {">"} {numero(d.meta_silhouette, 1)}) y por su interpretación de negocio.</p>
        <p>Estabilidad: ARI de {metrica(d.estabilidad_k3.ari_medio_submuestras)} con submuestras de 80 % y {metrica(d.estabilidad_k3.ari_medio_semillas)} entre semillas.</p>
        <p>DBSCAN marca como atípicos a {entero(d.atipicos_dbscan.clientes)} clientes de gasto muy alto (mediana {soles(d.atipicos_dbscan.monetario_mediana)} frente a {soles(d.atipicos_dbscan.monetario_mediana_resto)} del resto), que concentran el {pct(d.atipicos_dbscan.pct_ventas)} de las ventas.</p>
      </MethodNote>
    </>
  );
}

function MapaClientes({ d, seleccion, className }: { d: Segmentos; seleccion: Segmento | ""; className?: string }) {
  const opcion = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 16, top: 36, bottom: 24, containLabel: true },
    legend: { data: [...SEGMENTOS] },
    tooltip: { trigger: "item", formatter: (p: any) => filaTooltip(p.color, p.seriesName, "") },
    xAxis: { type: "value", name: "Componente 1", nameLocation: "middle", nameGap: 26, nameTextStyle: { color: COLORS.ink500 }, splitLine: { show: false }, axisLine: { show: true, lineStyle: { color: COLORS.line300 } }, axisLabel: { show: false } },
    yAxis: { type: "value", name: "Componente 2", nameLocation: "middle", nameGap: 12, nameTextStyle: { color: COLORS.ink500 }, axisLabel: { show: false } },
    series: SEGMENTOS.map((s) => ({
      name: s,
      type: "scatter",
      symbolSize: 5,
      large: true,
      itemStyle: { color: SEGMENTO_COLOR[s], opacity: !seleccion || seleccion === s ? 0.7 : 0.08 },
      data: d.pca.x.map((x, i) => (d.pca.segmento[i] === s ? [x, d.pca.y[i]] : null)).filter(Boolean) as number[][],
    })),
  }), [d, seleccion]);
  return (
    <ChartCard
      className={className}
      titulo="Los tres segmentos ocupan zonas distintas del mapa"
      subtitulo={`Muestra de ${entero(d.pca.x.length)} clientes proyectados con PCA (${pct(d.pca.varianza_2d_pct)} de la variación en 2 componentes)`}
      fuente="Cada punto es un cliente; los cercanos se parecen en recencia, frecuencia y gasto"
      nombreArchivo="mapa_clientes"
    >
      <Grafico opcion={opcion} alto={340} etiqueta="Mapa de clientes en dos componentes principales, coloreado por segmento. Los tres segmentos forman grupos separados." />
    </ChartCard>
  );
}

function TablaClientes({ segmento, setSegmento }: { segmento: string; setSegmento: (v: string | null) => void }) {
  const navegar = useNavigate();
  const [pagina, setPagina] = useState(1);
  const [tam, setTam] = useState(10);
  const [q, setQ] = useState("");
  const [qDeb, setQDeb] = useState("");
  const [orden, setOrden] = useState<SortingState>([{ id: "monetario", desc: true }]);
  useEffect(() => { const t = setTimeout(() => setQDeb(q), 250); return () => clearTimeout(t); }, [q]);
  useEffect(() => setPagina(1), [segmento, qDeb, tam, orden]);
  const params = new URLSearchParams({ pagina: String(pagina), tam: String(tam), orden: orden[0]?.id ?? "monetario", desc: String(orden[0]?.desc ?? true) });
  if (segmento) params.set("segmento", segmento);
  if (qDeb) params.set("q", qDeb);
  const { data, isFetching, error, refetch } = useApi<Pagina<FilaClienteSegmento>>(`/api/segmentos/clientes?${params}`);

  const columnas = useMemo<Columna<FilaClienteSegmento>[]>(() => [
    { accessorKey: "cliente_id", header: "Cliente", cell: (c) => <Link to={`/clientes/${c.getValue()}`} onClick={(e) => e.stopPropagation()} className="text-primary-700 hover:underline"><Id>{c.getValue()}</Id></Link> },
    { accessorKey: "segmento", header: "Segmento", enableSorting: false, cell: (c) => <SegmentBadge segmento={c.getValue()} /> },
    { accessorKey: "recencia", header: "Días sin comprar", meta: { derecha: true }, cell: (c) => entero(c.getValue()) },
    { accessorKey: "frecuencia", header: "Pedidos", meta: { derecha: true }, cell: (c) => entero(c.getValue()) },
    { accessorKey: "monetario", header: "Gasto", meta: { derecha: true }, cell: (c) => soles(c.getValue()) },
    { accessorKey: "clv", header: "CLV", meta: { derecha: true }, cell: (c) => soles(c.getValue()) },
    { accessorKey: "atipico_dbscan", header: "Atípico DBSCAN", enableSorting: false, cell: (c) => (c.getValue() ? <StatusBadge tono="info">Gasto atípico</StatusBadge> : <span className="text-ink-500">No</span>) },
    { id: "ficha", header: "", enableSorting: false, cell: (c) => <Link to={`/clientes/${c.row.original.cliente_id}`} onClick={(e) => e.stopPropagation()} className="text-body-sm font-medium whitespace-nowrap text-primary-700 hover:underline">Ver ficha</Link> },
  ], []);

  if (error) return <ErrorState error={error} reintentar={refetch} />;
  return (
    <DataTable
      etiqueta="Clientes del segmento"
      datos={data?.filas ?? []}
      columnas={columnas}
      cargando={isFetching && !data}
      claveFila={(f) => f.cliente_id}
      alClicFila={(f) => navegar(`/clientes/${f.cliente_id}`)}
      buscar={{ placeholder: "Buscar código de cliente", valor: q, alCambiar: setQ }}
      filtros={
        <>
          <Selector etiqueta="Segmento" etiquetaVisible value={segmento} alCambiar={(v) => setSegmento(v || null)} opciones={[{ valor: "", texto: "Todos los segmentos" }, ...SEGMENTOS.map((s) => ({ valor: s, texto: s }))]} />
          {segmento || q ? <Boton variante="fantasma" tam="compacto" onClick={() => { setSegmento(null); setQ(""); }}><X className="size-3.5" aria-hidden /> Limpiar</Boton> : null}
        </>
      }
      servidor={{ total: data?.total ?? 0, pagina, tam, alPagina: setPagina, alTam: setTam, orden, alOrden: setOrden }}
    />
  );
}

function CompararMetodos({ d }: { d: Segmentos }) {
  const filas = Object.entries(d.comparacion);
  const mejor = filas.reduce((a, b) => (b[1].silhouette > a[1].silhouette ? b : a))[0];
  return (
    <div className="overflow-x-auto rounded-md border border-line-200">
      <table className="w-full text-body-sm" aria-label="Comparación de métodos de clustering">
        <thead className="bg-surface-100 text-overline rotulo text-ink-500">
          <tr>
            <th className="h-10 px-3 text-left">Método</th>
            <th className="px-3 text-right"><Ayuda texto="Separación de los segmentos: de −1 a 1; más alto es mejor. Meta del proyecto: mayor que 0,4.">Silhouette</Ayuda></th>
            <th className="px-3 text-right"><Ayuda texto="Compacidad frente a separación; más bajo es mejor.">Davies-Bouldin</Ayuda></th>
            <th className="px-3 text-right">Calinski-Harabasz</th>
            <th className="px-3 text-right">Grupos</th>
            <th className="px-3 text-right">Ruido</th>
          </tr>
        </thead>
        <tbody>
          {filas.map(([n, m]) => (
            <tr key={n} className={cn("h-11 border-t border-line-200", n === mejor && "bg-primary-50")}>
              <td className="px-3 font-semibold text-ink-900">{n.replace("0.", "0,")}{n === mejor ? <StatusBadge tono="info" className="ml-2">Elegido</StatusBadge> : null}</td>
              <td className="px-3 text-right font-semibold tabular">{metrica(m.silhouette)}</td>
              <td className="px-3 text-right tabular">{metrica(m.davies_bouldin)}</td>
              <td className="px-3 text-right tabular">{numero(m.calinski_harabasz, 0)}</td>
              <td className="px-3 text-right tabular">{m.grupos}</td>
              <td className="px-3 text-right tabular">{pct(m.ruido_pct)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
