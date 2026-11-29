import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import type { EChartsOption } from "echarts";
import { ArrowRight, ChevronDown } from "lucide-react";
import { useApi } from "@/api/hooks";
import type { Evaluacion as TEvaluacion } from "@/api/tipos";
import { PageHeader } from "@/components/layout/PageHeader";
import { FilaKpi, KpiCard } from "@/components/KpiCard";
import { ChartCard } from "@/components/ChartCard";
import { EsqueletoPagina, ErrorState } from "@/components/Avisos";
import { Cumple, StatusBadge } from "@/components/Insignias";
import { Tarjeta, TituloTarjeta } from "@/components/ui";
import { Grafico } from "@/charts/Grafico";
import { COLORS } from "@/charts/theme";
import { numero } from "@/lib/format";
import { anclaTecnica, PANTALLA_TECNICA, resultadoTecnica } from "@/lib/tecnicas";
import { cn } from "@/lib/cn";

export default function Evaluacion() {
  const { data, error, isLoading, refetch } = useApi<TEvaluacion>("/api/evaluacion");
  const cabecera = <PageHeader titulo="Evaluación de los modelos" pregunta="¿Qué tan bien funciona cada técnica y responde a las preguntas de negocio?" />;
  if (isLoading) return <>{cabecera}<EsqueletoPagina /></>;
  if (error || !data) return <>{cabecera}<ErrorState error={error} reintentar={refetch} /></>;
  return <>{cabecera}<Contenido e={data} /></>;
}

function Contenido({ e }: { e: TEvaluacion }) {
  const { hash } = useLocation();
  const [resaltada, setResaltada] = useState<string | null>(null);
  useEffect(() => {
    if (!hash) return;
    const id = hash.slice(1);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setResaltada(id);
    }
  }, [hash]);
  const r = e.resultados;
  const cumplen = r.filter((x) => x.cumple).length;
  const superan = r.filter((x) => x.supera_referencia).length;
  const bs = e.bootstrap;

  return (
    <>
      <FilaKpi className="lg:grid-cols-3">
        <KpiCard etiqueta="Técnicas evaluadas" valor={r.length} contexto={r.map((x) => x.tecnica).join(" · ")} />
        <KpiCard etiqueta="Cumplen la meta" valor={`${cumplen} de ${r.length}`} contexto="Metas definidas en la comprensión del negocio" />
        <KpiCard etiqueta="Superan la referencia simple" valor={`${superan} de ${r.length}`} contexto="Cada técnica se compara con una alternativa sencilla" />
      </FilaKpi>

      <Tarjeta className="mt-6 p-6">
        <TituloTarjeta titulo={`${cumplen} de ${r.length} técnicas cumplen su meta en la partición de prueba`} subtitulo="Resultado de cada modelo elegido frente a su meta y a una referencia simple" />
        <div className="overflow-x-auto rounded-md border border-line-200">
          <table className="w-full text-body-sm" aria-label="Resultados por técnica">
            <thead className="bg-surface-100 text-overline rotulo text-ink-500">
              <tr>
                <th className="h-10 px-3 text-left">Técnica</th>
                <th className="px-3 text-left">Modelo y métrica</th>
                <th className="px-3 text-right">Resultado</th>
                <th className="px-3 text-right">Meta</th>
                <th className="px-3 text-left">Referencia simple</th>
                <th className="px-3 text-left">Estado</th>
                <th className="px-3"><span className="sr-only">Ver</span></th>
              </tr>
            </thead>
            <tbody>
              {r.map((x) => {
                const id = anclaTecnica(x.tecnica);
                return (
                  <tr key={x.tecnica} id={id} className={cn("scroll-mt-24 border-t border-line-200 align-top", resaltada === id && "animate-resaltar")}>
                    <td className="px-3 py-3 font-semibold text-ink-900">{x.tecnica}</td>
                    <td className="px-3 py-3">
                      <p className="text-ink-900">{x.modelo}</p>
                      <p className="text-caption text-ink-500">{x.metrica} · {x.validacion}</p>
                    </td>
                    <td className="px-3 py-3 text-right text-body font-bold text-ink-900 tabular">{resultadoTecnica(x.tecnica, x.resultado)}</td>
                    <td className="px-3 py-3 text-right whitespace-nowrap text-ink-500 tabular">{x.meta}</td>
                    <td className="px-3 py-3">
                      <p className="text-ink-700">{x.referencia_nombre}</p>
                      <p className="text-caption text-ink-500 tabular">{resultadoTecnica(x.tecnica, x.referencia)}{x.supera_referencia ? " · superada" : " · no superada"}</p>
                    </td>
                    <td className="px-3 py-3"><Cumple cumple={x.cumple} /></td>
                    <td className="px-3 py-3 text-right">
                      {PANTALLA_TECNICA[x.tecnica] ? <Link to={PANTALLA_TECNICA[x.tecnica]} className="inline-flex items-center gap-1 text-body-sm font-medium whitespace-nowrap text-primary-700 hover:underline">Ver <ArrowRight className="size-3.5" aria-hidden /></Link> : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Tarjeta>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ResultadoVsReferencia e={e} className="lg:col-span-7" />
        <Tarjeta className="p-6 lg:col-span-5">
          <TituloTarjeta titulo="¿La mejora es real?" subtitulo="Intervalos de confianza de 95 % por remuestreo (bootstrap)" />
          <dl className="space-y-4 text-body-sm">
            <div>
              <dt className="font-semibold text-ink-900">Series temporales · MAPE semanal</dt>
              <dd className="mt-1 text-ink-700">Modelo {numero(bs.series.mape_modelo_ic95[0], 2)} a {numero(bs.series.mape_modelo_ic95[1], 2)} % · referencia {numero(bs.series.mape_referencia_ic95[0], 2)} a {numero(bs.series.mape_referencia_ic95[1], 2)} %</dd>
              <dd className="mt-1 flex items-center gap-2"><StatusBadge tono={bs.series.mejora_puntos_ic95[0] > 0 ? "exito" : "advertencia"}>Mejora de {numero(bs.series.mejora_puntos_ic95[0], 2)} a {numero(bs.series.mejora_puntos_ic95[1], 2)} puntos</StatusBadge></dd>
              <dd className="mt-1 text-caption text-ink-500">Con {bs.series.semanas} semanas la ventaja es probable pero incierta: el límite inferior está cerca de cero.</dd>
            </div>
            <div className="border-t border-line-200 pt-4">
              <dt className="font-semibold text-ink-900">Regresión · R²</dt>
              <dd className="mt-1 text-ink-700">Modelo {numero(bs.regresion.r2_modelo_ic95[0], 3)} a {numero(bs.regresion.r2_modelo_ic95[1], 3)} · referencia {numero(bs.regresion.r2_referencia_ic95[0], 3)} a {numero(bs.regresion.r2_referencia_ic95[1], 3)}</dd>
              <dd className="mt-1"><StatusBadge tono={bs.regresion.mejora_r2_ic95[0] > 0 ? "exito" : "advertencia"}>Mejora de {numero(bs.regresion.mejora_r2_ic95[0], 3)} a {numero(bs.regresion.mejora_r2_ic95[1], 3)}</StatusBadge></dd>
              <dd className="mt-1 text-caption text-ink-500">Remuestreo de {bs.regresion.productos} productos completos: la mejora es clara.</dd>
            </div>
          </dl>
        </Tarjeta>
      </div>

      <h2 className="mt-8 mb-4 text-h2 font-semibold">Resultados que no alcanzan lo esperado</h2>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {e.no_alcanzadas.map((n) => (
          <Tarjeta key={n.analisis} className="flex flex-col p-5">
            <p className="font-semibold text-ink-900">{n.analisis}</p>
            <p className="mt-1 text-body-sm"><span className="font-bold text-danger-700 tabular">{n.resultado}</span> <span className="text-ink-500">· esperado {n.referencia_meta}</span></p>
            <p className="mt-3 text-caption font-semibold text-ink-500">Causa</p>
            <p className="text-body-sm text-ink-700">{n.causa}</p>
            <p className="mt-3 text-caption font-semibold text-ink-500">Decisión</p>
            <p className="text-body-sm text-ink-900">{n.decision}</p>
          </Tarjeta>
        ))}
      </div>

      <h2 className="mt-8 mb-4 text-h2 font-semibold">Respuestas a las preguntas de negocio</h2>
      <Tarjeta className="divide-y divide-line-200">
        {e.respuestas.map((x) => (
          <details key={x.n} className="group px-6 py-4">
            <summary className="flex cursor-pointer list-none items-center gap-3 text-body font-semibold text-ink-900 [&::-webkit-details-marker]:hidden">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-50 text-caption font-bold text-primary-700 tabular">{x.n}</span>
              <span className="flex-1">{x.pregunta}</span>
              <ChevronDown className="size-4 text-ink-500 transition-transform duration-200 group-open:rotate-180" aria-hidden />
            </summary>
            <p className="mt-2 pl-10 text-body-sm text-ink-700">{x.respuesta}</p>
          </details>
        ))}
      </Tarjeta>
    </>
  );
}

function ResultadoVsReferencia({ e, className }: { e: TEvaluacion; className?: string }) {
  // Normaliza cada técnica a su mejor valor para comparar en una misma escala (mayor siempre es mejor)
  const filas = e.resultados.map((x) => {
    const mejorMenor = x.mejor_si === "menor";
    const a = mejorMenor ? 1 / x.resultado : x.resultado;
    const b = mejorMenor ? (x.referencia ? 1 / x.referencia : 0) : x.referencia;
    const m = Math.max(a, b) || 1;
    return { t: x.tecnica, modelo: (100 * a) / m, referencia: (100 * b) / m, x };
  });
  const opcion = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 16, top: 36, bottom: 4, containLabel: true },
    legend: { data: ["Modelo elegido", "Referencia simple"] },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, formatter: (p: any) => { const f = filas[p[0].dataIndex].x; return `<b>${f.tecnica}</b><br/>${f.metrica}<br/>Modelo: ${resultadoTecnica(f.tecnica, f.resultado)}<br/>Referencia: ${resultadoTecnica(f.tecnica, f.referencia)}`; } },
    xAxis: { type: "category", data: filas.map((f) => f.t.replace("Minería de textos", "Textos").replace("Series temporales", "Series")), axisLabel: { color: COLORS.ink700, fontSize: 12, interval: 0 } },
    yAxis: { type: "value", max: 100, axisLabel: { formatter: (v: number) => `${v} %` } },
    series: [
      { name: "Modelo elegido", type: "bar", barWidth: 16, itemStyle: { color: COLORS.primary, borderRadius: [3, 3, 0, 0] }, data: filas.map((f) => Math.round(f.modelo)) },
      { name: "Referencia simple", type: "bar", barWidth: 16, itemStyle: { color: COLORS.line300, borderRadius: [3, 3, 0, 0] }, data: filas.map((f) => Math.round(f.referencia)) },
    ],
  }), [e]);
  return (
    <ChartCard className={className} titulo="Todos los modelos superan a su referencia simple" subtitulo="Resultado relativo al mejor de los dos (100 %); en MAPE se invierte porque menor es mejor" fuente="El tooltip muestra los valores reales de cada métrica" nombreArchivo="resultado_vs_referencia"
      datos={{ columnas: ["Técnica", "Métrica", "Modelo", "Referencia"], filas: e.resultados.map((x) => [x.tecnica, x.metrica, resultadoTecnica(x.tecnica, x.resultado), resultadoTecnica(x.tecnica, x.referencia)]) }}>
      <Grafico opcion={opcion} alto={280} etiqueta="Comparación normalizada del resultado de cada técnica frente a su referencia simple." />
    </ChartCard>
  );
}
