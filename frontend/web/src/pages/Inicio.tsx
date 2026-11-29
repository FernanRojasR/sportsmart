import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { EChartsOption } from "echarts";
import { AlertTriangle, CheckCircle2, ChevronRight, OctagonAlert, Presentation } from "lucide-react";
import { useRecorrido } from "@/components/RecorridoDemo";
import { useApi } from "@/api/hooks";
import type { Alerta, Resumen } from "@/api/tipos";
import { PageHeader } from "@/components/layout/PageHeader";
import { FilaKpi, KpiCard } from "@/components/KpiCard";
import { ChartCard } from "@/components/ChartCard";
import { EsqueletoPagina, ErrorState } from "@/components/Avisos";
import { Cumple, SegmentBadge } from "@/components/Insignias";
import { Boton, Tarjeta, TituloTarjeta } from "@/components/ui";
import { Grafico } from "@/charts/Grafico";
import { COLORS, SEGMENTO_COLOR, filaTooltip } from "@/charts/theme";
import { entero, fecha, mes, mesCorto, numero, pct, soles, solesCorto, solesEje } from "@/lib/format";
import { FECHA_CORTE } from "@/lib/umbrales";
import { anclaTecnica, resultadoTecnica } from "@/lib/tecnicas";
import { cn } from "@/lib/cn";

function saludo() {
  const h = new Date().getHours();
  return h < 5 ? "Buenas noches" : h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
}

export default function Inicio() {
  const { data, error, isLoading, refetch } = useApi<Resumen>("/api/resumen");
  if (isLoading) return <><PageHeader titulo="Resumen de SportSmart" pregunta={`Lo más importante de clientes, ventas y modelos al ${fecha(FECHA_CORTE)}`} /><EsqueletoPagina /></>;
  if (error || !data) return <><PageHeader titulo="Resumen de SportSmart" /><ErrorState error={error} reintentar={refetch} /></>;
  return <Contenido d={data} />;
}

function Contenido({ d }: { d: Resumen }) {
  const k = d.kpis;
  const navegar = useNavigate();
  const recorrido = useRecorrido();
  const sinCompra = Math.round(k.registrados * k.pct_sin_compra / 100);
  return (
    <>
      <PageHeader titulo="Resumen de SportSmart" pregunta={`${saludo()}. Esto es lo más importante de clientes, ventas y modelos al ${fecha(FECHA_CORTE)}.`}
        acciones={!recorrido.activo ? <Boton variante="primario" onClick={recorrido.iniciar}><Presentation className="size-4" aria-hidden /> Ver recorrido de demo</Boton> : undefined} />
      <FilaKpi>
        <KpiCard etiqueta="Ventas válidas" valor={solesCorto(k.ventas)} contexto={`${mes(k.periodo[0].slice(0, 7))} a ${mes(k.periodo[1].slice(0, 7))}`} enlace="/ventas/pronostico" />
        <KpiCard etiqueta="Pedidos válidos" valor={entero(k.pedidos)} contexto={`Ticket promedio ${soles(k.ventas / k.pedidos)}`} />
        <KpiCard etiqueta="Compradores" valor={entero(k.compradores)} contexto={`${pct(k.pct_sin_compra)} de los ${entero(k.registrados)} registrados (${entero(sinCompra)}) no tiene compras`} enlace="/clientes/segmentos" />
        <KpiCard
          etiqueta="Pronóstico 90 días"
          valor={soles(k.pronostico_90)}
          delta={{ texto: `${pct(Math.abs(k.variacion_90_pct))} vs 2025`, positivo: k.variacion_90_pct >= 0 }}
          contexto="oct a dic 2026"
          enlace="/ventas/pronostico"
        />
      </FilaKpi>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <VentasPronostico d={d} className="lg:col-span-8" />
        <Alertas alertas={d.alertas} className="lg:col-span-4" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Segmentos d={d} />
        <Sentimiento d={d} />
      </div>

      <Tarjeta className="mt-6 p-6">
        <TituloTarjeta titulo={`${d.modelos.filter((m) => m.cumple).length} de ${d.modelos.length} técnicas cumplen su meta`} subtitulo="Estado de los modelos en la partición de prueba" acciones={<Link to="/modelos/evaluacion" className="text-body-sm font-medium text-primary-700 hover:underline">Ver evaluación</Link>} />
        <div className="overflow-x-auto rounded-md border border-line-200">
          <table className="w-full text-body-sm" aria-label="Estado de los modelos">
            <thead className="bg-surface-100">
              <tr className="text-overline rotulo text-ink-500">
                <th className="h-10 px-3 text-left">Técnica</th>
                <th className="px-3 text-left">Modelo</th>
                <th className="px-3 text-left">Métrica</th>
                <th className="px-3 text-right">Resultado</th>
                <th className="px-3 text-right">Meta</th>
                <th className="px-3 text-left">Estado</th>
              </tr>
            </thead>
            <tbody>
              {d.modelos.map((m) => (
                <tr key={m.tecnica} onClick={() => navegar(`/modelos/evaluacion#${anclaTecnica(m.tecnica)}`)} className="h-11 cursor-pointer border-t border-line-200 hover:bg-surface-100">
                  <td className="px-3 font-semibold text-ink-900">{m.tecnica}</td>
                  <td className="px-3 text-ink-700">{m.modelo}</td>
                  <td className="px-3 text-ink-700">{m.metrica}</td>
                  <td className="px-3 text-right font-semibold text-ink-900 tabular">{resultadoTecnica(m.tecnica, m.resultado)}</td>
                  <td className="px-3 text-right whitespace-nowrap text-ink-500 tabular">{m.meta}</td>
                  <td className="px-3"><Cumple cumple={m.cumple} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Tarjeta>
    </>
  );
}

function VentasPronostico({ d, className }: { d: Resumen; className?: string }) {
  const opcion = useMemo<EChartsOption>(() => {
    const hist = d.ventas_mensuales;
    const fut = d.pronostico_mensual;
    const meses = [...hist.map((h) => h.mes), ...fut.map((f) => f.mes)];
    const ultimo = hist[hist.length - 1];
    return {
      grid: { left: 8, right: 24, top: 36, bottom: 8, containLabel: true },
      legend: { data: ["Ventas reales", "Pronóstico"] },
      tooltip: {
        trigger: "axis",
        formatter: (p: any) => {
          const filas = (p as any[]).filter((x) => x.value !== null && x.value !== undefined && !(x.seriesName === "Pronóstico" && x.dataIndex === hist.length - 1));
          return `<div style="font-weight:600;margin-bottom:4px">${mes(p[0].axisValue)}</div>${filas.map((x) => filaTooltip(x.color, x.seriesName, soles(x.value))).join("")}`;
        },
      },
      xAxis: { type: "category", data: meses, boundaryGap: false, axisLabel: { formatter: (v: string) => (v.endsWith("-01") ? v.slice(0, 4) : ""), interval: 0 } },
      yAxis: { type: "value", axisLabel: { formatter: (v: number) => solesEje(v) } },
      series: [
        { name: "Ventas reales", type: "line", data: [...hist.map((h) => h.ventas), ...fut.map(() => null)], showSymbol: false, lineStyle: { width: 1.5, color: COLORS.ink500 }, itemStyle: { color: COLORS.ink500 },
          markLine: { silent: true, symbol: "none", lineStyle: { type: "dashed", color: COLORS.line300 }, label: { formatter: `Hoy (${fecha(FECHA_CORTE)})`, color: COLORS.ink500, fontSize: 12, position: "end" }, data: [{ xAxis: ultimo.mes }] } },
        { name: "Pronóstico", type: "line", data: [...hist.map((h, i) => (i === hist.length - 1 ? h.ventas : null)), ...fut.map((f) => f.pronostico)], showSymbol: true, symbolSize: 6, lineStyle: { width: 2.5, color: COLORS.primary }, itemStyle: { color: COLORS.primary } },
      ],
    };
  }, [d]);
  return (
    <ChartCard
      className={className}
      titulo={`Las ventas crecerán ${pct(d.kpis.variacion_90_pct)} en los próximos 90 días`}
      subtitulo="Ventas mensuales en soles y pronóstico de octubre a diciembre de 2026"
      fuente={<>Fuente: pedidos válidos · Modelo: Prophet con calendario y campañas · El rango probable está en <Link to="/ventas/pronostico" className="text-primary-700 hover:underline">Pronóstico</Link></>}
      nombreArchivo="ventas_pronostico"
      datos={{ columnas: ["Mes", "Ventas reales", "Pronóstico"], filas: [...d.ventas_mensuales.map((h) => [mesCorto(h.mes), soles(h.ventas), "—"]), ...d.pronostico_mensual.map((f) => [mesCorto(f.mes), "—", soles(f.pronostico)])] }}
    >
      <Grafico opcion={opcion} alto={300} etiqueta={`Ventas mensuales desde enero de 2023 y pronóstico de ${soles(d.kpis.pronostico_90)} para los próximos 90 días, ${pct(d.kpis.variacion_90_pct)} más que el mismo periodo de 2025.`} />
    </ChartCard>
  );
}

const ICONO_ALERTA: Record<Alerta["tipo"], { icono: typeof AlertTriangle; clase: string }> = {
  peligro: { icono: OctagonAlert, clase: "text-danger-700 bg-danger-50" },
  advertencia: { icono: AlertTriangle, clase: "text-warning-700 bg-warning-50" },
  exito: { icono: CheckCircle2, clase: "text-success-700 bg-success-50" },
};

function Alertas({ alertas, className }: { alertas: Alerta[]; className?: string }) {
  return (
    <Tarjeta className={cn("flex flex-col p-6", className)}>
      <TituloTarjeta titulo="Dónde actuar" subtitulo="Alertas calculadas con umbrales sobre los modelos" />
      <ul className="flex flex-1 flex-col divide-y divide-line-200">
        {alertas.map((a) => {
          const { icono: Icono, clase } = ICONO_ALERTA[a.tipo];
          return (
            <li key={a.texto}>
              <Link to={a.enlace} className="group flex items-start gap-3 py-3 first:pt-0">
                <span className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md", clase)}>
                  <Icono className="size-4" aria-hidden />
                  <span className="sr-only">{a.tipo === "peligro" ? "Prioridad alta" : a.tipo === "advertencia" ? "Atención" : "Sin problemas"}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-body-sm text-ink-900">
                    {a.valor !== null ? <strong className="font-bold tabular">{entero(a.valor)} </strong> : null}
                    {a.texto}
                  </span>
                  <span className="block text-caption text-ink-500">{a.detalle}</span>
                </span>
                <ChevronRight className="mt-1.5 size-4 shrink-0 text-ink-400 transition-transform group-hover:translate-x-0.5 group-hover:text-primary-700" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
    </Tarjeta>
  );
}

function Segmentos({ d }: { d: Resumen }) {
  const val = d.segmentos.find((s) => s.segmento === "Valiosos inactivos");
  const opcion = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 16, top: 8, bottom: 8, containLabel: true },
    legend: { show: false },
    tooltip: { trigger: "item", formatter: (p: any) => filaTooltip(p.color, `${p.seriesName} · ${p.name}`, pct(p.value)) },
    xAxis: { type: "value", max: 100, show: false },
    yAxis: { type: "category", data: ["Ventas", "Clientes"], axisLine: { show: false }, axisLabel: { color: COLORS.ink700, fontSize: 13, fontWeight: 600 } },
    series: d.segmentos.map((s, i) => ({
      name: s.segmento,
      type: "bar",
      stack: "total",
      barWidth: 28,
      itemStyle: { color: SEGMENTO_COLOR[s.segmento], borderRadius: i === d.segmentos.length - 1 ? [0, 3, 3, 0] : i === 0 ? [3, 0, 0, 3] : 0, borderColor: "#fff", borderWidth: 1 },
      label: { show: true, formatter: (p: any) => (p.value >= 8 ? `${numero(p.value, 1)} %` : ""), color: "#fff", fontWeight: 600, fontSize: 12 },
      data: [s.pct_ventas, s.pct_clientes],
    })),
  }), [d]);
  return (
    <ChartCard
      titulo={val ? `Valiosos inactivos: ${pct(val.pct_clientes, 0)} de los clientes y ${pct(val.pct_ventas, 0)} de las ventas` : "Segmentos de clientes"}
      subtitulo="Participación de cada segmento en compradores y en ventas históricas"
      fuente={<>K-Means sobre RFM, 3 segmentos · <Link to="/clientes/segmentos" className="text-primary-700 hover:underline">Ver segmentación</Link></>}
      nombreArchivo="segmentos"
      datos={{ columnas: ["Segmento", "Clientes", "% clientes", "% ventas"], filas: d.segmentos.map((s) => [s.segmento, entero(s.clientes), pct(s.pct_clientes), pct(s.pct_ventas)]) }}
    >
      <Grafico opcion={opcion} alto={150} etiqueta={d.segmentos.map((s) => `${s.segmento}: ${pct(s.pct_clientes)} de los clientes y ${pct(s.pct_ventas)} de las ventas`).join(". ")} />
      <ul className="mt-3 grid grid-cols-3 gap-3 border-t border-line-200 pt-3">
        {d.segmentos.map((s) => (
          <li key={s.segmento}>
            <SegmentBadge segmento={s.segmento} className="text-caption" />
            <p className="mt-0.5 text-body-sm font-semibold text-ink-900 tabular">{entero(s.clientes)} clientes</p>
          </li>
        ))}
      </ul>
    </ChartCard>
  );
}

function Sentimiento({ d }: { d: Resumen }) {
  const s = d.sentimiento;
  const partes = [
    { nombre: "Positivo", valor: s.Positivo, color: COLORS.exito },
    { nombre: "Mixto", valor: s.Mixto, color: COLORS.advertencia },
    { nombre: "Negativo", valor: s.Negativo, color: COLORS.peligro },
    { nombre: "Neutro", valor: s.Neutro, color: COLORS.line300 },
  ].filter((p) => p.valor > 0);
  const total = partes.reduce((a, p) => a + p.valor, 0);
  const pos = (100 * s.Positivo) / total;
  const opcion = useMemo<EChartsOption>(() => ({
    tooltip: { trigger: "item", formatter: (p: any) => filaTooltip(p.color, p.name, `${entero(p.value)} (${pct(p.percent)})`) },
    legend: { orient: "vertical", left: "58%", top: "middle", icon: "circle", itemGap: 14, formatter: (n: string) => { const p = partes.find((x) => x.nombre === n)!; return `${n}  ${pct((100 * p.valor) / total)}`; }, textStyle: { fontSize: 13, color: COLORS.ink700 } },
    series: [{ type: "pie", radius: ["58%", "82%"], center: ["28%", "50%"], avoidLabelOverlap: true, label: { show: true, position: "center", formatter: `{a|${numero(pos, 0)} %}\n{b|positivas}`, rich: { a: { fontSize: 26, fontWeight: 700, color: COLORS.ink900, lineHeight: 32 }, b: { fontSize: 12, color: COLORS.ink500 } } },
      emphasis: { scale: false, label: { show: true } }, itemStyle: { borderColor: "#fff", borderWidth: 2 }, data: partes.map((p) => ({ name: p.nombre, value: p.valor, itemStyle: { color: p.color } })) }],
  }), [d]);
  return (
    <ChartCard
      titulo={`${pct(pos, 0)} de los comentarios son positivos`}
      subtitulo={`Sentimiento de ${entero(total)} opiniones con comentario`}
      fuente={<>Lo que más molesta: <strong className="font-semibold text-ink-700">{s.aspecto_mas_negativo.toLowerCase()}</strong> · <Link to="/opiniones?tab=temas" className="text-primary-700 hover:underline">Ver opiniones</Link></>}
      nombreArchivo="sentimiento"
      datos={{ columnas: ["Sentimiento", "Opiniones", "%"], filas: partes.map((p) => [p.nombre, entero(p.valor), pct((100 * p.valor) / total)]) }}
    >
      <Grafico opcion={opcion} alto={250} etiqueta={`${pct(pos)} de las opiniones son positivas. El aspecto con más menciones negativas es ${s.aspecto_mas_negativo}.`} />
    </ChartCard>
  );
}
