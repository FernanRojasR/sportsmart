import { Fragment, useMemo } from "react";
import type { EChartsOption } from "echarts";
import { ChevronRight, Info } from "lucide-react";
import { useApi } from "@/api/hooks";
import type { Monitoreo as TMonitoreo } from "@/api/tipos";
import { PageHeader } from "@/components/layout/PageHeader";
import { FilaKpi, KpiCard } from "@/components/KpiCard";
import { ChartCard } from "@/components/ChartCard";
import { DataTable, type Columna } from "@/components/DataTable";
import { EsqueletoPagina, ErrorState, InsightCallout, MethodNote } from "@/components/Avisos";
import { EstadoDrift, Id, Semaforo } from "@/components/Insignias";
import { Tarjeta, TituloTarjeta } from "@/components/ui";
import { Grafico } from "@/charts/Grafico";
import { COLORS } from "@/charts/theme";
import { entero, fecha, mes, mesCorto, metrica, numero, pct } from "@/lib/format";
import { negocio } from "@/lib/variables";
import { resultadoTecnica } from "@/lib/tecnicas";
import { cn } from "@/lib/cn";

const PASOS = ["Datos nuevos", "Pipeline", "Modelo", "Predicción", "Monitoreo", "¿Drift?", "Reentrenar"];
const PASO_ACTUAL: Record<TMonitoreo["estado_general"], number> = { Estable: 4, Vigilar: 5, Reentrenar: 6 };

export default function Monitoreo() {
  const { data, error, isLoading, refetch } = useApi<TMonitoreo>("/api/monitoreo");
  const cabecera = (v?: TMonitoreo) => (
    <PageHeader titulo="Monitoreo de modelos" pregunta="¿Los modelos siguen funcionando bien con datos nuevos?"
      acciones={v ? <span className="rounded-md border border-line-300 bg-white px-3 py-2 text-body-sm text-ink-700">Ventana: entrenamiento frente a compradores activos al {fecha("2026-09-30")}</span> : undefined} />
  );
  if (isLoading) return <>{cabecera()}<EsqueletoPagina /></>;
  if (error || !data) return <>{cabecera()}<ErrorState error={error} reintentar={refetch} /></>;
  return <>{cabecera(data)}<Contenido m={data} /></>;
}

function Contenido({ m }: { m: TMonitoreo }) {
  const u = m.umbrales;
  const conDrift = m.variables.filter((v) => v.psi > u.psi_vigilar);
  const actual = PASO_ACTUAL[m.estado_general];
  const motivo = m.estado_general === "Vigilar" && conDrift.length && !conDrift.some((v) => m.importancia.includes(v.variable))
    ? `Cambiaron ${conDrift.map((v) => negocio(v.variable).toLowerCase()).join(", ")}, que pesan poco en el modelo. Las predicciones (PSI ${numero(m.prediccion.psi, 3)}) y el AUC se mantienen: no hace falta reentrenar todavía, pero conviene revisar el calendario de campañas.`
    : m.motivo;

  const columnas = useMemo<Columna<TMonitoreo["registro"][number]>[]>(() => [
    { accessorKey: "tecnica", header: "Técnica", cell: (c) => <span className="font-semibold text-ink-900">{c.getValue()}</span> },
    { accessorKey: "modelo", header: "Modelo" },
    { accessorKey: "version", header: "Versión", cell: (c) => <Id>v{c.getValue()}</Id> },
    { accessorKey: "fecha", header: "Fecha", cell: (c) => fecha(c.getValue()) },
    { accessorKey: "huella", header: "Datos (huella)", enableSorting: false, cell: (c) => (c.getValue() ? <span title={c.row.original.datos ?? ""}><Id className="text-ink-700">{String(c.getValue()).slice(0, 8)}…</Id></span> : "—") },
    { accessorKey: "resultado", header: "Métrica", meta: { derecha: true }, cell: (c) => <span className="whitespace-nowrap">{c.row.original.metrica.replace(" (%)", "")} <strong className="text-ink-900">{resultadoTecnica(c.row.original.tecnica, c.getValue())}</strong></span> },
    { accessorKey: "estado", header: "Estado", cell: (c) => <Semaforo tono="exito">{c.getValue()}</Semaforo> },
  ], []);

  return (
    <>
      <FilaKpi>
        <KpiCard etiqueta="Estado general" valor={<span className="text-[22px]"><EstadoDrift estado={m.estado_general} /></span>} contexto={`Modelo de ${m.modelo.toLowerCase()} v${m.version}`} />
        <KpiCard etiqueta="Variables con drift" valor={`${m.variables_con_drift} de ${m.variables_total}`} contexto={`PSI mayor que ${numero(u.psi_vigilar, 2)}`} ayuda="Cambio en los datos (PSI): menos de 0,10 estable · de 0,10 a 0,25 vigilar · más de 0,25 reentrenar." />
        <KpiCard etiqueta="AUC último corte" valor={metrica(m.auc_ultimo_corte)} contexto={`Corte de ${mes(m.corte_ultimo)} · umbral ${numero(u.auc_reentrenar, 2)}`} />
        <KpiCard etiqueta="Último entrenamiento" valor={fecha(m.ultimo_entrenamiento)} contexto={<>Versión <span className="font-mono">v{m.version}</span> · {entero(m.ventana.filas_referencia)} clientes</>} />
      </FilaKpi>

      <Tarjeta className="mt-6 p-6">
        <TituloTarjeta titulo="Flujo de mantenimiento" subtitulo="Ciclo de vida del modelo; se resalta el paso en el que está ahora" />
        <ol className="flex flex-wrap items-center gap-y-3">
          {PASOS.map((p, i) => (
            <Fragment key={p}>
              <li aria-current={i === actual ? "step" : undefined}
                className={cn("rounded-md border px-3.5 py-2 text-body-sm font-medium", i === actual ? "border-warning-500 bg-warning-50 text-warning-700" : i < actual ? "border-primary-300 bg-primary-50 text-primary-700" : "border-line-200 bg-white text-ink-500")}>
                {p}{i === actual ? <span className="ml-1.5 text-caption font-semibold">(ahora)</span> : null}
              </li>
              {i < PASOS.length - 1 ? <ChevronRight className="mx-1.5 size-4 text-ink-400" aria-hidden /> : null}
            </Fragment>
          ))}
        </ol>
      </Tarjeta>

      <InsightCallout className="mt-6" titulo={`Decisión: ${m.estado_general.toLowerCase()}`}>{motivo}</InsightCallout>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Psi m={m} />
        <Desempeno m={m} />
      </div>

      <Tarjeta className="mt-6 p-6">
        <h2 className="mb-4 text-h3 font-semibold">Registro de versiones</h2>
        <DataTable etiqueta="Registro de versiones de los modelos" datos={m.registro} columnas={columnas} claveFila={(r) => r.tecnica} />
      </Tarjeta>

      <div className="mt-6 flex gap-3 rounded-lg border border-line-200 bg-white px-5 py-4 text-body-sm text-ink-700">
        <Info className="mt-0.5 size-4 shrink-0 text-primary-700" aria-hidden />
        <p>PSI &lt; {numero(u.psi_vigilar, 2)} estable · {numero(u.psi_vigilar, 2)} a {numero(u.psi_reentrenar, 2)} vigilar · &gt; {numero(u.psi_reentrenar, 2)} reentrenar si afecta a una de las cinco variables más influyentes, si cambian las predicciones o si el AUC baja de {numero(u.auc_reentrenar, 2)}.</p>
      </div>

      <MethodNote className="mt-6" resumen="PSI por deciles de entrenamiento · AUC en cortes mensuales con etiqueta observada">
        <p><strong>Referencia:</strong> {m.ventana.referencia.toLowerCase()} ({entero(m.ventana.filas_referencia)} clientes). <strong>Actual:</strong> {m.ventana.actual.toLowerCase()} ({entero(m.ventana.filas_actual)} clientes).</p>
        <p><strong>PSI</strong> (índice de estabilidad de la población) compara la distribución de cada variable en 10 tramos definidos con los datos de entrenamiento.</p>
        <p><strong>Desempeño:</strong> AUC del modelo desplegado en cada corte mensual cuya etiqueta (compra o no en los 180 días siguientes) ya se observó. El corte de abril de 2026 coincide con los datos de entrenamiento y no cuenta para la decisión.</p>
        <p><strong>Auditoría:</strong> cada predicción de la API se registra con fecha, versión, entrada y salida en SQLite (ver Auditoría).</p>
      </MethodNote>
    </>
  );
}

function Psi({ m }: { m: TMonitoreo }) {
  const u = m.umbrales;
  const filas = [...m.variables].sort((a, b) => a.psi - b.psi);
  const max = Math.max(0.3, ...filas.map((v) => v.psi)) * 1.1;
  const opcion = useMemo<EChartsOption>(() => ({
    grid: { left: 16, right: 48, top: 8, bottom: 8, containLabel: true },
    tooltip: { trigger: "item", formatter: (p: any) => { const v = filas[p.dataIndex]; return `<b>${negocio(v.variable)}</b><br/>PSI ${numero(v.psi, 3)} · ${v.estado}<br/>Media entrenamiento ${numero(v.media_entrenamiento, 2)} · actual ${numero(v.media_actual, 2)}`; } },
    xAxis: { type: "value", max: Math.ceil(max * 20) / 20, axisLabel: { formatter: (v: number) => numero(v, 2) } },
    yAxis: { type: "category", data: filas.map((v) => negocio(v.variable)), axisLine: { show: false }, axisLabel: { color: COLORS.ink700, fontSize: 11, width: 210, overflow: "truncate" } },
    series: [{
      type: "bar", barWidth: 10,
      data: filas.map((v) => ({ value: v.psi, itemStyle: { color: v.psi > u.psi_reentrenar ? COLORS.peligro : v.psi > u.psi_vigilar ? COLORS.advertencia : COLORS.exito, borderRadius: [0, 3, 3, 0] } })),
      label: { show: true, position: "right", formatter: (p: any) => numero(p.value, 3), fontSize: 11, color: COLORS.ink700 },
      markArea: { silent: true, data: [
        [{ xAxis: 0, itemStyle: { color: COLORS.exitoSuave, opacity: 0.6 } }, { xAxis: u.psi_vigilar }],
        [{ xAxis: u.psi_vigilar, itemStyle: { color: COLORS.advertenciaSuave, opacity: 0.8 } }, { xAxis: u.psi_reentrenar }],
        [{ xAxis: u.psi_reentrenar, itemStyle: { color: COLORS.peligroSuave, opacity: 0.8 } }, { xAxis: Math.ceil(max * 20) / 20 }],
      ] },
    }],
  }), [m]);
  const peor = m.variables[0];
  return (
    <ChartCard titulo={`${negocio(peor.variable)} es la variable que más cambió`} subtitulo="Cambio en los datos por variable (PSI) con zonas estable, vigilar y reentrenar"
      fuente={`Predicciones: PSI ${numero(m.prediccion.psi, 3)} (${m.prediccion.estado.toLowerCase()}); probabilidad media ${pct(m.prediccion.media_referencia_pct)} → ${pct(m.prediccion.media_actual_pct)}`}
      nombreArchivo="psi_variables" datos={{ columnas: ["Variable", "PSI", "Estado", "Media entrenamiento", "Media actual"], filas: m.variables.map((v) => [negocio(v.variable), numero(v.psi, 3), v.estado, numero(v.media_entrenamiento, 2), numero(v.media_actual, 2)]) }}>
      <Grafico opcion={opcion} alto={filas.length * 22 + 24} etiqueta={`PSI por variable; ${m.variables_con_drift} de ${m.variables_total} superan el umbral de vigilancia.`} />
    </ChartCard>
  );
}

function Desempeno({ m }: { m: TMonitoreo }) {
  const d = m.desempeno;
  const opcion = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 24, top: 16, bottom: 8, containLabel: true },
    tooltip: { trigger: "axis", formatter: (p: any) => { const x = d[p[0].dataIndex]; return `<b>Corte ${mes(x.corte)}</b>${x.en_entrenamiento ? " (datos de entrenamiento)" : ""}<br/>AUC ${metrica(x.auc)}<br/>${entero(x.clientes)} clientes · abandono ${pct(x.tasa_abandono_pct)}`; } },
    xAxis: { type: "category", data: d.map((x) => x.corte), axisLabel: { formatter: (v: string) => mesCorto(v) } },
    yAxis: { type: "value", min: 0.6, max: 0.9, axisLabel: { formatter: (v: number) => numero(v, 2) } },
    series: [
      { name: "AUC por corte", type: "line", data: d.map((x) => ({ value: x.auc, itemStyle: { color: x.en_entrenamiento ? COLORS.line300 : COLORS.primary } })), lineStyle: { color: COLORS.primary, width: 2 }, itemStyle: { color: COLORS.primary }, symbolSize: 6,
        markLine: { silent: true, symbol: "none", lineStyle: { color: COLORS.peligro, type: "dashed" }, label: { formatter: `Umbral de reentrenamiento ${numero(m.umbrales.auc_reentrenar, 2)}`, color: COLORS.peligro, position: "insideEndTop", fontSize: 11 }, data: [{ yAxis: m.umbrales.auc_reentrenar }] } },
    ],
  }), [m]);
  const validos = d.filter((x) => !x.en_entrenamiento);
  const min = Math.min(...validos.map((x) => x.auc));
  return (
    <ChartCard titulo={`El AUC se mantiene entre ${metrica(min)} y ${metrica(Math.max(...validos.map((x) => x.auc)))}`} subtitulo="Desempeño del modelo desplegado en cortes mensuales anteriores, con la etiqueta ya observada"
      fuente="El último punto (gris) corresponde al mes de entrenamiento" nombreArchivo="auc_tiempo"
      datos={{ columnas: ["Corte", "Clientes", "AUC", "Abandono"], filas: d.map((x) => [mesCorto(x.corte), entero(x.clientes), metrica(x.auc), pct(x.tasa_abandono_pct)]) }}>
      <Grafico opcion={opcion} alto={330} etiqueta={`AUC mensual del modelo de abandono, siempre por encima del umbral de ${numero(m.umbrales.auc_reentrenar, 2)}.`} />
    </ChartCard>
  );
}
