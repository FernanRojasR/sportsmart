import { useMemo, useState } from "react";
import type { EChartsOption } from "echarts";
import { Info } from "lucide-react";
import { useApi } from "@/api/hooks";
import type { Series } from "@/api/tipos";
import { PageHeader } from "@/components/layout/PageHeader";
import { FilaKpi, KpiCard } from "@/components/KpiCard";
import { ChartCard } from "@/components/ChartCard";
import { EsqueletoPagina, ErrorState, MethodNote } from "@/components/Avisos";
import { Segmentado } from "@/components/ui";
import { Grafico } from "@/charts/Grafico";
import { COLORS, filaTooltip } from "@/charts/theme";
import { fecha, numero, pct, soles, solesCorto } from "@/lib/format";
import { FECHA_CORTE } from "@/lib/umbrales";
import { useParametro } from "@/lib/useParametro";

const HORIZONTES = [7, 30, 60, 90] as const;
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const corto = (iso: string) => { const [, m, d] = iso.split("-"); return `${Number(d)} ${MESES[Number(m) - 1]}`; };
const MESES_LARGOS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
function rango(lo: number, hi: number) {
  if (hi >= 1_000_000) return `S/ ${numero(lo / 1e6, 2)} – ${numero(hi / 1e6, 2)} M`;
  if (hi >= 100_000) return `S/ ${numero(lo / 1000, 0)} – ${numero(hi / 1000, 0)} mil`;
  return `S/ ${numero(lo, 0)} – ${numero(hi, 0)}`;
}
const nombreModelo = (m: string) => m.replace("Referencia (mismo día hace 52 semanas)", "Referencia: mismo día hace 52 semanas");

export default function Pronostico() {
  const { data, error, isLoading, refetch } = useApi<Series>("/api/series");
  const [h, setH] = useParametro("horizonte", "90");
  const horizonte = (HORIZONTES as readonly number[]).includes(Number(h)) ? Number(h) : 90;
  const cabecera = (
    <PageHeader titulo="Pronóstico de ventas" pregunta="¿Cuánto venderemos en los próximos días?"
      acciones={<Segmentado etiqueta="Horizonte en días" valor={horizonte} alCambiar={(v) => setH(String(v))} opciones={HORIZONTES.map((x) => ({ valor: x, texto: `${x} días` }))} />} />
  );
  if (isLoading) return <>{cabecera}<EsqueletoPagina /></>;
  if (error || !data) return <>{cabecera}<ErrorState error={error} reintentar={refetch} /></>;
  return <>{cabecera}<Contenido s={data} horizonte={horizonte} /></>;
}

function Contenido({ s, horizonte }: { s: Series; horizonte: number }) {
  const f = s.pronostico_futuro[String(horizonte)];
  const variacion = 100 * (f.pronostico / f.mismo_periodo_anio_anterior - 1);
  const p = s.prueba_6_meses[s.mejor_modelo];
  const fin = s.pronostico[horizonte - 1]?.fecha;
  return (
    <>
      <FilaKpi className="lg:grid-cols-3">
        <KpiCard etiqueta={`Ventas esperadas ${horizonte} días`} valor={soles(f.pronostico)} delta={{ texto: `${pct(Math.abs(variacion))} vs 2025`, positivo: variacion >= 0 }} contexto={`Del 01/10/2026 al ${fecha(fin)}`} />
        <KpiCard etiqueta="Rango probable (80 %)" valor={rango(f.limite_inferior_80, f.limite_superior_80)} contexto="8 de cada 10 veces el total caería en este rango" ayuda="Intervalo de predicción del 80 % para el total del periodo, obtenido por simulación del modelo." />
        <KpiCard etiqueta="Error en prueba" valor={`${numero(p.mape_semanal, 2)} %`} contexto={`MAPE semanal · ${s.mejor_modelo} · meta < ${numero(s.meta_mape_semanal, 0)} %`} ayuda="Error promedio del pronóstico (MAPE): cuánto se equivocó, en promedio, al pronosticar cada semana de los últimos 6 meses." />
      </FilaKpi>

      <Curva s={s} horizonte={horizonte} variacion={variacion} />

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Comparacion s={s} />
        <Estacionalidad s={s} />
      </div>

      <div className="mt-6 flex gap-3 rounded-lg border border-line-200 bg-white px-5 py-4 text-body-sm text-ink-700">
        <Info className="mt-0.5 size-4 shrink-0 text-primary-700" aria-hidden />
        <p><strong className="text-ink-900">Supuesto:</strong> {s.supuesto_campanias.replace("El calendario futuro de campañas repite el de hace 52 semanas.", "el calendario de campañas es igual al del año anterior.")} Útil para planificar por semana o periodo; el error diario es mayor ({numero(p.mape_diario, 1)} %).</p>
      </div>

      <MethodNote className="mt-6" resumen={`${s.mejor_modelo} con calendario y campañas · prueba en los últimos ${s.serie.dias_prueba} días`}>
        <p>Serie diaria de ventas válidas del {fecha(s.serie.inicio)} al {fecha(s.serie.fin)} ({numero(s.serie.dias, 0)} días). Se compararon una referencia estacional, SARIMA, SARIMAX y Prophet en los últimos 6 meses, con 4 orígenes de validación y la temporada alta de 2025.</p>
        <p>Prophet incluye la estacionalidad semanal y anual, las quincenas (los días de quincena venden {numero((s.descomposicion.efecto_quincena - 1) * 100, 0)} % más) y el descuento de las campañas.</p>
        <p>El rango probable se calcula para el total del periodo; por eso es más estrecho, en proporción, que la banda diaria del gráfico.</p>
      </MethodNote>
    </>
  );
}

function Curva({ s, horizonte, variacion }: { s: Series; horizonte: number; variacion: number }) {
  const opcion = useMemo<EChartsOption>(() => {
    const historia = s.curva_prueba.fechas.slice(-120).map((d, i, a) => [d, (s.curva_prueba.real as number[])[s.curva_prueba.fechas.length - a.length + i]]);
    const fut = s.pronostico.slice(0, horizonte);
    return {
      grid: { left: 8, right: 24, top: 40, bottom: 8, containLabel: true },
      legend: { data: ["Ventas reales", "Pronóstico", "Rango probable (80 %)"] },
      tooltip: {
        trigger: "axis",
        formatter: (ps: any) => {
          const d = ps[0].axisValue as string;
          const pf = fut.find((x) => x.fecha === d);
          const real = historia.find((x) => x[0] === d);
          let t = `<div style="font-weight:600;margin-bottom:4px">${fecha(d)}</div>`;
          if (real) t += filaTooltip(COLORS.ink500, "Ventas reales", soles(real[1] as number));
          if (pf) t += filaTooltip(COLORS.primary, "Pronóstico", soles(pf.pronostico)) + filaTooltip("rgba(42,120,214,.25)", "Rango 80 %", `${soles(pf.limite_inferior)} – ${numero(pf.limite_superior, 0)}`);
          return t;
        },
      },
      xAxis: { type: "category", boundaryGap: false, data: [...historia.map((x) => x[0] as string), ...fut.map((x) => x.fecha)], axisLabel: { formatter: (v: string) => (v.endsWith("-01") ? corto(v) : ""), interval: 0 } },
      yAxis: { type: "value", axisLabel: { formatter: (v: number) => solesCorto(v) } },
      series: [
        { name: "Ventas reales", type: "line", showSymbol: false, data: [...historia.map((x) => x[1]), ...fut.map(() => null)], lineStyle: { width: 1.5, color: COLORS.ink500 }, itemStyle: { color: COLORS.ink500 },
          markLine: { silent: true, symbol: "none", lineStyle: { type: "dashed", color: COLORS.line300 }, label: { formatter: `Hoy (${fecha(FECHA_CORTE)})`, color: COLORS.ink500, position: "end" }, data: [{ xAxis: FECHA_CORTE }] } },
        { name: "banda-base", type: "line", stack: "banda", showSymbol: false, silent: true, lineStyle: { opacity: 0 }, data: [...historia.map(() => null), ...fut.map((x) => x.limite_inferior)], tooltip: { show: false } },
        { name: "Rango probable (80 %)", type: "line", stack: "banda", showSymbol: false, silent: true, lineStyle: { opacity: 0 }, itemStyle: { color: "rgba(42,120,214,.25)" }, areaStyle: { color: COLORS.primary, opacity: 0.18 }, data: [...historia.map(() => null), ...fut.map((x) => x.limite_superior - x.limite_inferior)] },
        { name: "Pronóstico", type: "line", showSymbol: horizonte <= 24, symbolSize: 5, data: [...historia.map(() => null), ...fut.map((x) => x.pronostico)], lineStyle: { width: 2, color: COLORS.primary }, itemStyle: { color: COLORS.primary } },
      ],
    };
  }, [s, horizonte]);
  return (
    <ChartCard
      className="mt-6"
      titulo={`Las ventas ${variacion >= 0 ? "crecerán" : "caerán"} ${pct(Math.abs(variacion))} en los próximos ${horizonte} días`}
      subtitulo="Ventas diarias de los últimos 4 meses y pronóstico con su rango probable del 80 %"
      fuente={`Fuente: pedidos válidos · Modelo: ${s.mejor_modelo} · Comparación contra el mismo periodo de 2025`}
      nombreArchivo={`pronostico_${horizonte}d`}
      datos={{ columnas: ["Fecha", "Pronóstico", "Mínimo 80 %", "Máximo 80 %"], filas: s.pronostico.slice(0, horizonte).map((x) => [fecha(x.fecha), soles(x.pronostico), soles(x.limite_inferior), soles(x.limite_superior)]) }}
    >
      <Grafico opcion={opcion} alto={340} etiqueta={`Pronóstico diario de ventas para ${horizonte} días: ${soles(s.pronostico_futuro[String(horizonte)].pronostico)} en total.`} />
    </ChartCard>
  );
}

function Comparacion({ s }: { s: Series }) {
  const filas = Object.entries(s.prueba_6_meses).sort((a, b) => b[1].mape_semanal - a[1].mape_semanal);
  const opcion = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 56, top: 4, bottom: 4, containLabel: true },
    tooltip: { trigger: "item", formatter: (p: any) => { const m = filas[p.dataIndex][1]; return `<b>${nombreModelo(filas[p.dataIndex][0])}</b><br/>MAPE semanal ${numero(m.mape_semanal, 2)} %<br/>MAPE diario ${numero(m.mape_diario, 2)} %`; } },
    xAxis: { type: "value", show: false, max: Math.ceil(Math.max(s.meta_mape_semanal, ...filas.map(([, m]) => m.mape_semanal)) + 2) },
    yAxis: { type: "category", data: filas.map(([n]) => (n.startsWith("Referencia") ? "Referencia estacional" : n)), axisLine: { show: false }, axisLabel: { color: COLORS.ink700, fontSize: 12 } },
    series: [{ type: "bar", barWidth: 18, data: filas.map(([n, m]) => ({ value: m.mape_semanal, itemStyle: { color: n === s.mejor_modelo ? COLORS.accent : n.startsWith("Referencia") ? COLORS.line300 : COLORS.primary } })),
      label: { show: true, position: "right", formatter: (p: any) => `${numero(p.value, 2)} %`, color: COLORS.ink700, fontSize: 12 },
      markLine: { silent: true, symbol: "none", lineStyle: { color: COLORS.ink700, type: "dashed" }, label: { formatter: `Meta ${numero(s.meta_mape_semanal, 0)} %`, color: COLORS.ink700, fontSize: 11 }, data: [{ xAxis: s.meta_mape_semanal }] } }],
  }), [s]);
  const p = s.prueba_6_meses[s.mejor_modelo];
  return (
    <ChartCard
      titulo={`${s.mejor_modelo} tiene el menor error semanal`}
      subtitulo="Error promedio por semana (MAPE) en los últimos 6 meses; menor es mejor"
      fuente={`${s.mejor_modelo}: R² diario ${numero(p.r2_diario, 3)} · error en el total del periodo ${numero(p.error_total_pct, 1)} %`}
      nombreArchivo="comparacion_series"
      datos={{ columnas: ["Modelo", "MAPE semanal", "MAPE diario", "Error total"], filas: Object.entries(s.prueba_6_meses).map(([n, m]) => [nombreModelo(n), `${numero(m.mape_semanal, 2)} %`, `${numero(m.mape_diario, 2)} %`, `${numero(m.error_total_pct, 2)} %`]) }}
    >
      <Grafico opcion={opcion} alto={200} etiqueta={`Comparación del error semanal de los modelos de series temporales; ${s.mejor_modelo} es el mejor.`} />
    </ChartCard>
  );
}

function Estacionalidad({ s }: { s: Series }) {
  const [vista, setVista] = useState<"mes" | "dia">("mes");
  const datos = vista === "mes" ? Object.entries(s.indice_mes).map(([m, v]) => [MESES[Number(m) - 1], v] as [string, number]) : Object.entries(s.descomposicion.indice_dia_semana) as [string, number][];
  const max = datos.reduce((a, b) => (b[1] > a[1] ? b : a));
  const opcion = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 8, top: 16, bottom: 4, containLabel: true },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, formatter: (p: any) => `<b>${p[0].name}</b><br/>Índice ${numero(p[0].value, 2)} (${numero((p[0].value - 1) * 100, 0)} % frente al promedio)` },
    xAxis: { type: "category", data: datos.map((d) => d[0]) },
    yAxis: { type: "value", min: 0.6, axisLabel: { formatter: (v: number) => numero(v, 1) } },
    series: [{ type: "bar", barWidth: vista === "mes" ? 18 : 26, data: datos.map(([n, v]) => ({ value: v, itemStyle: { color: n === max[0] ? COLORS.accent : COLORS.primary, borderRadius: [3, 3, 0, 0] } })),
      markLine: { silent: true, symbol: "none", lineStyle: { color: COLORS.line300, type: "dashed" }, label: { formatter: "Promedio", color: COLORS.ink500, fontSize: 11, position: "insideStartTop" }, data: [{ yAxis: 1 }] } }],
  }), [vista, s]);
  return (
    <ChartCard
      titulo={vista === "mes" ? `${MESES_LARGOS[MESES.indexOf(max[0])]} vende ${numero((max[1] - 1) * 100, 0)} % más que un mes promedio` : `Los fines de semana se vende más`}
      subtitulo={vista === "mes" ? "Índice estacional por mes (1 = promedio)" : "Índice por día de la semana (1 = promedio)"}
      acciones={<Segmentado tam="compacto" etiqueta="Estacionalidad" valor={vista} alCambiar={setVista} opciones={[{ valor: "mes", texto: "Mes" }, { valor: "dia", texto: "Día" }]} />}
      fuente="Calculado sobre las ventas válidas de 2023 a 2026"
      nombreArchivo={`estacionalidad_${vista}`}
      datos={{ columnas: [vista === "mes" ? "Mes" : "Día", "Índice"], filas: datos.map(([n, v]) => [n, numero(v, 2)]) }}
    >
      <Grafico opcion={opcion} alto={200} etiqueta={`Índice estacional por ${vista === "mes" ? "mes" : "día de la semana"}; el máximo es ${max[0]}.`} />
    </ChartCard>
  );
}
