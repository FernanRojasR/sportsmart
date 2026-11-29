import { useMemo } from "react";
import type { EChartsOption } from "echarts";
import { useApi } from "@/api/hooks";
import type { Asociacion as TAsociacion, Regla } from "@/api/tipos";
import { PageHeader } from "@/components/layout/PageHeader";
import { FilaKpi, KpiCard } from "@/components/KpiCard";
import { ChartCard } from "@/components/ChartCard";
import { DataTable, type Columna } from "@/components/DataTable";
import { EmptyState, EsqueletoPagina, ErrorState, MethodNote } from "@/components/Avisos";
import { StatusBadge } from "@/components/Insignias";
import { Ayuda, Deslizador, PanelPestana, Pestanas, Selector, Tarjeta, TituloTarjeta } from "@/components/ui";
import { Grafico } from "@/charts/Grafico";
import { COLORS } from "@/charts/theme";
import { entero, numero, pct } from "@/lib/format";
import { useParametro } from "@/lib/useParametro";
import { cn } from "@/lib/cn";

const AYUDA_LIFT = "Fuerza de la asociación (lift): cuántas veces más probable es comprar B si se compró A, frente al azar. Mayor que 1 indica relación.";

export default function Asociacion() {
  const { data, error, isLoading, refetch } = useApi<TAsociacion>("/api/asociacion");
  const cabecera = <PageHeader titulo="Compras conjuntas" pregunta="¿Qué productos se compran juntos y qué conviene ofrecer?" />;
  if (isLoading) return <>{cabecera}<EsqueletoPagina /></>;
  if (error || !data) return <>{cabecera}<ErrorState error={error} reintentar={refetch} /></>;
  return <>{cabecera}<Contenido a={data} /></>;
}

function Contenido({ a }: { a: TAsociacion }) {
  const simples = useMemo(() => a.reglas_tabla.filter((r) => r.n_antecedente === 1 && !r.redundante), [a]);
  const antecedentes = useMemo(() => [...new Set(simples.map((r) => r.antecedente))].sort(), [simples]);
  const [ant, setAnt] = useParametro("producto", antecedentes.includes("Casaca cortaviento") ? "Casaca cortaviento" : antecedentes[0]);
  const [liftTxt, setLift] = useParametro("lift", "1.5");
  const [tab, setTab] = useParametro("tab", "reglas");
  const liftMin = Number(liftTxt) || 1.5;
  const recomendadas = simples.filter((r) => r.antecedente === ant && r.lift >= liftMin).sort((x, y) => y.lift - x.lift);
  const v = a.validacion_temporal;

  return (
    <>
      <FilaKpi>
        <KpiCard etiqueta="Reglas encontradas" valor={entero(a.reglas.total)} contexto={`Fuerza > ${numero(a.reglas.lift_min, 1)} y frecuencia ≥ ${numero(a.reglas.soporte_min * 100, 0)} %`} />
        <KpiCard etiqueta="No redundantes" valor={entero(a.reglas.no_redundantes)} contexto="Sin reglas más generales que digan lo mismo" />
        <KpiCard etiqueta="Fuerza máxima (lift)" valor={numero(a.reglas.lift_max, 2)} contexto={`Mediana ${numero(a.reglas.lift_mediana, 2)}`} ayuda={AYUDA_LIFT} />
        <KpiCard etiqueta="Estables al año siguiente" valor={`${v.se_mantienen_lift} de ${v.reglas_entrenamiento}`} contexto={`Mantienen la fuerza en ${entero(v.pedidos_prueba)} pedidos posteriores`} />
      </FilaKpi>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Tarjeta className="p-6 lg:col-span-5">
          <TituloTarjeta titulo="Recomendador" subtitulo="Elige lo que compra el cliente y ajusta la fuerza mínima" />
          <div className="space-y-5">
            <div className="flex flex-col gap-1.5">
              <span className="text-body-sm font-semibold text-ink-900">Si el cliente compra…</span>
              <Selector etiqueta="Subcategoría que compra el cliente" value={ant} alCambiar={(x) => setAnt(x)} opciones={antecedentes.map((x) => ({ valor: x, texto: x }))} className="[&_select]:w-full [&_select]:h-10" />
            </div>
            <Deslizador etiqueta="Fuerza mínima (lift)" valor={liftMin} min={1.5} max={6} paso={0.5} alCambiar={(x) => setLift(String(x))} formato={(x) => numero(x, 1)} />
            <p className="text-caption text-ink-500">Hay reglas para {antecedentes.length} de las {a.canastas.subcategorias} subcategorías. El {pct(a.canastas.pct_multi_subcategoria)} de los pedidos incluye más de una subcategoría.</p>
          </div>
        </Tarjeta>
        <ChartCard
          className="lg:col-span-7"
          titulo={recomendadas.length ? `Ofrecer junto a «${ant}»: ${recomendadas[0].consecuente}` : `Sin recomendaciones para «${ant}»`}
          subtitulo="Fuerza de la asociación; el tooltip muestra probabilidad y frecuencia"
          fuente="Reglas de un solo antecedente, no redundantes, FP-Growth por subcategoría"
          nombreArchivo="recomendaciones"
          datos={{ columnas: ["Ofrecer", "Fuerza", "Probabilidad", "Frecuencia"], filas: recomendadas.map((r) => [r.consecuente, numero(r.lift, 2), pct(r.confianza * 100), pct(r.soporte * 100, 2)]) }}
        >
          {recomendadas.length ? <BarrasRecomendacion reglas={recomendadas} /> : <EmptyState titulo="Ninguna regla alcanza esa fuerza" descripcion="Baja la fuerza mínima o elige otra subcategoría." />}
        </ChartCard>
      </div>

      <ChartCard className="mt-6" titulo="Las asociaciones más fuertes se dan dentro de un mismo deporte" subtitulo="Fuerza (lift) de cada regla: si compra la fila, también compra la columna" fuente="Celdas vacías: la combinación no supera los umbrales de frecuencia y fuerza" nombreArchivo="mapa_calor_lift">
        <MapaCalor reglas={simples} />
      </ChartCard>

      <Tarjeta className="mt-6 p-6">
        <Pestanas etiqueta="Detalle de las reglas" activa={tab as "reglas" | "algoritmos"} alCambiar={(x) => setTab(x)} pestanas={[{ id: "reglas", texto: "Todas las reglas" }, { id: "algoritmos", texto: "Apriori vs FP-Growth vs ECLAT" }]} />
        <div className="pt-5">{tab === "algoritmos" ? <PanelPestana id="algoritmos"><Algoritmos a={a} /></PanelPestana> : <PanelPestana id="reglas"><TodasReglas reglas={a.reglas_tabla} /></PanelPestana>}</div>
      </Tarjeta>

      <MethodNote className="mt-6" resumen={`FP-Growth sobre ${entero(a.canastas.pedidos)} pedidos agrupados por subcategoría`}>
        <p>Cada pedido válido es una canasta de subcategorías ({numero(a.canastas.items_por_pedido, 2)} ítems por pedido en promedio). A nivel de producto la frecuencia máxima de un par es {numero(a.nivel_producto.soporte_max_par_pct, 3)} %, demasiado baja; por eso se trabaja por subcategoría.</p>
        <p>Umbrales: frecuencia (soporte) ≥ {numero(a.reglas.soporte_min * 100, 0)} %, probabilidad (confianza) ≥ {numero(a.reglas.confianza_min * 100, 0)} % y fuerza (lift) &gt; {numero(a.reglas.lift_min, 1)}.</p>
        <p>Validación temporal: reglas obtenidas con {entero(v.pedidos_entrenamiento)} pedidos anteriores y comprobadas con {entero(v.pedidos_prueba)} pedidos posteriores; correlación del lift entre ambos periodos de {numero(v.correlacion_lift, 3)}.</p>
      </MethodNote>
    </>
  );
}

function BarrasRecomendacion({ reglas }: { reglas: Regla[] }) {
  const filas = [...reglas].reverse();
  const opcion = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 56, top: 4, bottom: 4, containLabel: true },
    tooltip: { trigger: "item", formatter: (p: any) => { const r = filas[p.dataIndex]; return `<b>${r.consecuente}</b><br/>Fuerza ${numero(r.lift, 2)}<br/>Probabilidad ${pct(r.confianza * 100)}<br/>Frecuencia ${pct(r.soporte * 100, 2)} de los pedidos`; } },
    xAxis: { type: "value", show: false },
    yAxis: { type: "category", data: filas.map((r) => r.consecuente), axisLine: { show: false }, axisLabel: { color: COLORS.ink700, fontSize: 13 } },
    series: [{ type: "bar", barWidth: 20, data: filas.map((r, i) => ({ value: r.lift, itemStyle: { color: i === filas.length - 1 ? COLORS.accent : COLORS.primary } })), label: { show: true, position: "right", formatter: (p: any) => numero(p.value, 1), color: COLORS.ink700, fontWeight: 600 } }],
  }), [reglas]);
  return <Grafico opcion={opcion} alto={Math.max(120, filas.length * 40 + 16)} etiqueta={`Productos recomendados: ${reglas.map((r) => `${r.consecuente} con fuerza ${numero(r.lift, 1)}`).join(", ")}.`} />;
}

function MapaCalor({ reglas }: { reglas: Regla[] }) {
  const filas = [...new Set(reglas.map((r) => r.antecedente))].sort();
  const cols = [...new Set(reglas.map((r) => r.consecuente))].sort();
  const max = Math.max(...reglas.map((r) => r.lift));
  const opcion = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 16, top: 8, bottom: 64, containLabel: true },
    tooltip: { formatter: (p: any) => `Si compra <b>${filas[p.value[1]]}</b><br/>ofrecer <b>${cols[p.value[0]]}</b><br/>Fuerza ${numero(p.value[2], 2)}` },
    xAxis: { type: "category", data: cols, position: "bottom", axisLabel: { rotate: 35, color: COLORS.ink700, fontSize: 11, interval: 0 }, splitArea: { show: false } },
    yAxis: { type: "category", data: filas, axisLabel: { color: COLORS.ink700, fontSize: 11 }, inverse: true },
    visualMap: { min: 1.5, max: Math.ceil(max), orient: "horizontal", left: "center", bottom: 0, itemWidth: 12, itemHeight: 160, text: [`Fuerza ${Math.ceil(max)}`, "1,5"], textStyle: { color: COLORS.ink500, fontSize: 11 }, inRange: { color: ["#d6e6fa", "#86b6ef", COLORS.primary, COLORS.primary900] }, calculable: false },
    series: [{ type: "heatmap", data: reglas.map((r) => ({ value: [cols.indexOf(r.consecuente), filas.indexOf(r.antecedente), r.lift], label: { color: r.lift >= 5 ? "#fff" : COLORS.ink900 } })), label: { show: true, formatter: (p: any) => numero(p.value[2], 1), fontSize: 10 }, itemStyle: { borderColor: "#fff", borderWidth: 2, borderRadius: 3 } }],
  }), [reglas]);
  return <Grafico opcion={opcion} alto={Math.max(260, filas.length * 26 + 120)} etiqueta="Mapa de calor de la fuerza de asociación entre subcategorías." />;
}

function TodasReglas({ reglas }: { reglas: Regla[] }) {
  const columnas = useMemo<Columna<Regla>[]>(() => [
    { accessorKey: "antecedente", header: "Si compra", cell: (c) => <span className="font-medium text-ink-900">{c.getValue()}</span> },
    { accessorKey: "consecuente", header: "Ofrecer", cell: (c) => c.getValue() },
    { accessorKey: "soporte", header: "Frecuencia", meta: { derecha: true }, cell: (c) => pct(c.getValue() * 100, 2) },
    { accessorKey: "confianza", header: "Probabilidad", meta: { derecha: true }, cell: (c) => pct(c.getValue() * 100) },
    { accessorKey: "lift", header: "Fuerza", meta: { derecha: true }, cell: (c) => <span className="font-semibold text-ink-900">{numero(c.getValue(), 2)}</span> },
    { accessorKey: "redundante", header: "Tipo", cell: (c) => (c.getValue() ? <StatusBadge tono="neutro">Redundante</StatusBadge> : <StatusBadge tono="info">Útil</StatusBadge>) },
  ], []);
  return <DataTable etiqueta="Reglas de asociación" datos={reglas} columnas={columnas} buscar={{ placeholder: "Buscar subcategoría" }} ordenInicial={[{ id: "lift", desc: true }]} claveFila={(r) => `${r.antecedente}>${r.consecuente}`} />;
}

function Algoritmos({ a }: { a: TAsociacion }) {
  const soportes = [...new Set(a.comparacion.map((c) => c.soporte_min))].sort((x, y) => y - x);
  const algos = ["Apriori", "FP-Growth", "ECLAT"];
  return (
    <div className="overflow-x-auto rounded-md border border-line-200">
      <table className="w-full text-body-sm" aria-label="Comparación de algoritmos de reglas de asociación">
        <thead className="bg-surface-100 text-overline rotulo text-ink-500">
          <tr>
            <th className="h-10 px-3 text-left">Frecuencia mínima</th>
            <th className="px-3 text-right">Conjuntos frecuentes</th>
            {algos.map((x) => <th key={x} className="px-3 text-right"><Ayuda texto="Memoria máxima usada durante la búsqueda, en MB.">{x}</Ayuda></th>)}
            <th className="px-3 text-left">Resultados</th>
          </tr>
        </thead>
        <tbody>
          {soportes.map((s) => {
            const f = a.comparacion.filter((c) => c.soporte_min === s);
            const min = Math.min(...f.map((c) => c.memoria_mb));
            return (
              <tr key={s} className={cn("h-11 border-t border-line-200", s === a.reglas.soporte_min && "bg-primary-50")}>
                <td className="px-3 font-semibold text-ink-900 tabular">{numero(s * 100, 1)} %{s === a.reglas.soporte_min ? <StatusBadge tono="info" className="ml-2">Usado</StatusBadge> : null}</td>
                <td className="px-3 text-right tabular">{entero(f[0]?.conjuntos)}</td>
                {algos.map((x) => { const c = f.find((y) => y.algoritmo === x); return <td key={x} className={cn("px-3 text-right tabular", c?.memoria_mb === min && "font-semibold text-success-700")}>{c ? `${numero(c.memoria_mb, 2)} MB` : "—"}</td>; })}
                <td className="px-3">{f.every((c) => c.resultados_identicos) ? <StatusBadge tono="exito">Idénticos</StatusBadge> : <StatusBadge tono="peligro">Difieren</StatusBadge>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="border-t border-line-200 px-3 py-2 text-caption text-ink-500">Los tres algoritmos encuentran exactamente los mismos conjuntos; FP-Growth y ECLAT usan mucha menos memoria que Apriori. Se eligió FP-Growth.</p>
    </div>
  );
}
