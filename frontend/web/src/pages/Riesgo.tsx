import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { EChartsOption } from "echarts";
import { Download, Star, X } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/api/hooks";
import type { ClienteRiesgo, ResumenClasificacion } from "@/api/tipos";
import { PageHeader } from "@/components/layout/PageHeader";
import { FilaKpi, KpiCard } from "@/components/KpiCard";
import { ChartCard } from "@/components/ChartCard";
import { DataTable, type Columna } from "@/components/DataTable";
import { EsqueletoPagina, ErrorState, MethodNote } from "@/components/Avisos";
import { Id, NivelBadge, SegmentBadge, StatusBadge } from "@/components/Insignias";
import { Boton, Deslizador, PanelPestana, Pestanas, Selector, Tarjeta } from "@/components/ui";
import { Grafico } from "@/charts/Grafico";
import { BarrasImportancia } from "@/charts/Importancia";
import { COLORS, filaTooltip } from "@/charts/theme";
import { entero, metrica, numero, pct, pp, soles } from "@/lib/format";
import { negocio } from "@/lib/variables";
import { nivelRiesgo, SEGMENTOS, type Nivel } from "@/lib/umbrales";
import { useParametro } from "@/lib/useParametro";
import { descargarCsv } from "@/lib/csv";
import { cn } from "@/lib/cn";

export default function Riesgo() {
  const r = useApi<ResumenClasificacion>("/api/clasificacion/resumen");
  const c = useApi<ClienteRiesgo[]>("/api/clasificacion/clientes");
  const cabecera = <PageHeader titulo="Riesgo de abandono" pregunta="¿Qué clientes activos podrían dejar de comprar en los próximos 180 días?" />;
  if (r.isLoading || c.isLoading) return <>{cabecera}<EsqueletoPagina /></>;
  if (r.error || c.error || !r.data || !c.data) return <>{cabecera}<ErrorState error={r.error ?? c.error} reintentar={() => { r.refetch(); c.refetch(); }} /></>;
  return <Contenido r={r.data} clientes={c.data} />;
}

function Contenido({ r, clientes }: { r: ResumenClasificacion; clientes: ClienteRiesgo[] }) {
  const navegar = useNavigate();
  const [umbralTxt, setUmbral] = useParametro("umbral", String(Math.round(r.puntuacion.umbral_alto * 100)));
  const [nivel, setNivel] = useParametro("nivel");
  const [segmento, setSegmento] = useParametro("segmento");
  const [depto, setDepto] = useParametro("departamento");
  const [tab, setTab] = useParametro("tab", "modelos");
  const umbral = Math.min(90, Math.max(35, Number(umbralTxt) || 60)) / 100;
  const medio = r.puntuacion.umbral_medio;
  const m = r.modelos[r.desplegado];

  // Recalcular niveles con el umbral elegido, en el navegador
  const conNivel = useMemo(() => clientes.map((c) => ({ ...c, nivel: nivelRiesgo(c.probabilidad, umbral, medio) as Nivel })), [clientes, umbral, medio]);
  const altos = conNivel.filter((c) => c.nivel === "Alto");
  const clvRiesgo = altos.reduce((a, c) => a + (c.clv ?? 0), 0);
  const departamentos = useMemo(() => [...new Set(clientes.map((c) => c.departamento).filter(Boolean) as string[])].sort(), [clientes]);
  const filtrados = conNivel.filter((c) => (!nivel || c.nivel === nivel) && (!segmento || c.segmento === segmento) && (!depto || c.departamento === depto));
  const opUmbral = r.prueba.umbrales.reduce((a, b) => (Math.abs(b.umbral - umbral) < Math.abs(a.umbral - umbral) ? b : a));

  const exportar = () => {
    descargarCsv(`campania_retencion_${nivel || "todos"}`, ["cliente_id", "probabilidad_pct", "nivel", "segmento", "departamento", "motivo_principal", "clv"],
      filtrados.map((c) => [c.cliente_id, Math.round(c.probabilidad * 1000) / 10, c.nivel, c.segmento, c.departamento, negocio(c.motivo_principal), Math.round(c.clv * 100) / 100]));
    toast.success(`Lista exportada con ${entero(filtrados.length)} clientes`);
  };

  const columnas = useMemo<Columna<(typeof conNivel)[number]>[]>(() => [
    { accessorKey: "cliente_id", header: "Cliente", cell: (c) => <Link to={`/clientes/${c.getValue()}`} onClick={(e) => e.stopPropagation()} className="text-primary-700 hover:underline"><Id>{c.getValue()}</Id></Link> },
    { accessorKey: "probabilidad", header: "Probabilidad", meta: { derecha: true }, cell: (c) => <span className="font-semibold text-ink-900">{pct(c.getValue() * 100, 0)}</span> },
    { accessorKey: "nivel", header: "Nivel", cell: (c) => <NivelBadge nivel={c.getValue()} /> },
    { accessorKey: "segmento", header: "Segmento", cell: (c) => <SegmentBadge segmento={c.getValue()} /> },
    { accessorKey: "motivo_principal", header: "Principal motivo", enableSorting: false, cell: (c) => (c.getValue() ? <span title={c.getValue()}>{negocio(c.getValue())} <span className="text-ink-500 tabular">({pp(c.row.original.motivo_pp ?? 0)})</span></span> : <span className="text-ink-500">Ninguno aumenta el riesgo</span>) },
    { accessorKey: "recencia", header: "Días sin comprar", meta: { derecha: true }, cell: (c) => entero(c.getValue()) },
    { accessorKey: "clv", header: "CLV", meta: { derecha: true }, cell: (c) => soles(c.getValue()) },
    { id: "ficha", header: "", enableSorting: false, cell: (c) => <Link to={`/clientes/${c.row.original.cliente_id}`} onClick={(e) => e.stopPropagation()} className="font-medium whitespace-nowrap text-primary-700 hover:underline">Ver ficha</Link> },
  ], []);

  return (
    <>
      <PageHeader
        titulo="Riesgo de abandono"
        pregunta="¿Qué clientes activos podrían dejar de comprar en los próximos 180 días?"
        acciones={<Boton onClick={exportar} variante="primario"><Download className="size-4" aria-hidden /> Exportar lista para campaña</Boton>}
      />
      <FilaKpi>
        <KpiCard etiqueta="Clientes evaluados" valor={entero(clientes.length)} contexto="Compradores activos al 30/09/2026" ayuda="Clientes con al menos una compra válida en los últimos 180 días." />
        <KpiCard etiqueta={`Riesgo alto (≥ ${numero(umbral * 100, 0)} %)`} valor={entero(altos.length)} contexto={`${pct((100 * altos.length) / clientes.length)} de los evaluados`} enlace={`/clientes/riesgo?nivel=Alto&umbral=${Math.round(umbral * 100)}`} />
        <KpiCard etiqueta="CLV en riesgo" valor={soles(clvRiesgo)} contexto="Valor futuro de los clientes con riesgo alto" ayuda="Suma del valor futuro estimado (CLV) de los clientes con riesgo alto." />
        <KpiCard etiqueta="Calidad del modelo" valor={`AUC ${metrica(m.auc)}`} contexto={`Recall ${metrica(m.recall)} · meta AUC > ${numero(r.meta_auc, 2)}`} ayuda="AUC: capacidad de ordenar a quienes abandonan por encima de quienes no (1 es perfecto, 0,5 es azar). Recall: porcentaje de los que abandonan que el modelo detecta." enlace="#modelos" />
      </FilaKpi>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          titulo={`${entero(altos.length)} clientes superan el ${numero(umbral * 100, 0)} % de riesgo`}
          subtitulo="Distribución de la probabilidad de abandono de los compradores activos"
          fuente={`En la prueba, con este umbral el modelo detecta el ${pct(opUmbral.recall * 100, 0)} de los que abandonan, con precisión de ${pct(opUmbral.precision * 100, 0)}`}
          nombreArchivo="distribucion_riesgo"
          datos={{ columnas: ["Probabilidad", "Clientes"], filas: r.puntuacion.histograma.map((n, i) => [`${i * 5}–${i * 5 + 5} %`, entero(n)]) }}
        >
          <Histograma valores={r.puntuacion.histograma} umbral={umbral} medio={medio} />
          <Deslizador className="mt-4" etiqueta="Umbral de riesgo alto" valor={Math.round(umbral * 100)} min={35} max={90} paso={5} alCambiar={(v) => setUmbral(String(v))} formato={(v) => `${v} %`} />
        </ChartCard>
        <ChartCard
          titulo="Lo que más impulsa el abandono es el tiempo sin comprar"
          subtitulo="Importancia media de cada variable (valor SHAP absoluto, en escala logit)"
          fuente={<>Modelo {r.desplegado} v{r.version} · <Link to="/modelos/explicabilidad" className="text-primary-700 hover:underline">Ver explicabilidad</Link></>}
          nombreArchivo="importancia_abandono"
          datos={{ columnas: ["Variable", "SHAP medio"], filas: Object.entries(r.importancia_global).map(([k, v]) => [negocio(k), numero(v, 3)]) }}
        >
          <BarrasImportancia valores={r.importancia_global} alto={300} etiqueta="Importancia de las variables en el modelo de abandono; la más importante son los días desde la última compra." />
        </ChartCard>
      </div>

      <Tarjeta className="mt-6 p-6">
        <h2 className="mb-4 text-h3 font-semibold">Clientes con mayor riesgo</h2>
        <DataTable
          etiqueta="Clientes ordenados por riesgo de abandono"
          datos={filtrados}
          columnas={columnas}
          claveFila={(f) => f.cliente_id}
          alClicFila={(f) => navegar(`/clientes/${f.cliente_id}`)}
          buscar={{ placeholder: "Buscar código de cliente" }}
          ordenInicial={[{ id: "probabilidad", desc: true }]}
          filtros={
            <>
              <Selector etiqueta="Nivel" value={nivel} alCambiar={(v) => setNivel(v || null)} opciones={[{ valor: "", texto: "Todos los niveles" }, { valor: "Alto", texto: "Riesgo alto" }, { valor: "Medio", texto: "Riesgo medio" }, { valor: "Bajo", texto: "Riesgo bajo" }]} />
              <Selector etiqueta="Segmento" value={segmento} alCambiar={(v) => setSegmento(v || null)} opciones={[{ valor: "", texto: "Todos los segmentos" }, ...SEGMENTOS.map((s) => ({ valor: s, texto: s }))]} />
              <Selector etiqueta="Departamento" value={depto} alCambiar={(v) => setDepto(v || null)} opciones={[{ valor: "", texto: "Todos los departamentos" }, ...departamentos.map((d) => ({ valor: d, texto: d }))]} />
              {nivel || segmento || depto ? <Boton variante="fantasma" tam="compacto" onClick={() => { setNivel(null); setSegmento(null); setDepto(null); }}><X className="size-3.5" aria-hidden /> Limpiar</Boton> : null}
            </>
          }
        />
      </Tarjeta>

      <Tarjeta className="mt-6 p-6" id="modelos">
        <Pestanas etiqueta="Detalle del modelo" activa={tab as "modelos" | "matriz" | "roc"} alCambiar={(v) => setTab(v)} pestanas={[{ id: "modelos", texto: "Comparación de modelos" }, { id: "matriz", texto: "Matriz de confusión" }, { id: "roc", texto: "Curvas ROC y PR" }]} />
        <div className="pt-5">
          {tab === "matriz" ? <PanelPestana id="matriz"><Matriz r={r} /></PanelPestana> : tab === "roc" ? <PanelPestana id="roc"><Curvas r={r} /></PanelPestana> : <PanelPestana id="modelos"><Comparacion r={r} /></PanelPestana>}
        </div>
      </Tarjeta>

      <MethodNote className="mt-6" resumen="Objetivo: no compra en 180 días tras el corte · Validación cruzada de 5 pliegues · Prueba 25 %">
        <p><strong>Objetivo:</strong> un comprador activo (con compras en los 180 días previos al corte del {r.datos.corte.split("-").reverse().join("/")}) abandona si no vuelve a comprar en los {r.datos.ventana_dias} días siguientes. Tasa observada: {pct(r.datos.tasa_abandono_pct)}.</p>
        <p><strong>Datos:</strong> {entero(r.datos.entrenamiento)} clientes para entrenar y {entero(r.datos.prueba)} para probar, estratificados. Las {r.datos.variables.length} variables se calcularon solo con hechos anteriores al corte.</p>
        <p><strong>Balanceo:</strong> las clases están casi equilibradas; se comparó con y sin SMOTE (aplicado solo dentro de cada pliegue).</p>
        <p><strong>Despliegue:</strong> {r.mejor_validacion} obtuvo el mejor AUC de validación; {r.desplegado} quedó a {numero(r.diferencia_validacion, 3)} (tolerancia {numero(r.tolerancia_despliegue, 2)}) y se despliega porque permite explicaciones SHAP exactas. Luego se reentrenó con todos los datos etiquetados y se aplicó a los compradores activos al 30/09/2026.</p>
        <p><strong>Niveles:</strong> bajo &lt; {numero(medio * 100, 0)} %, medio {numero(medio * 100, 0)} a {numero(umbral * 100, 0)} %, alto ≥ {numero(umbral * 100, 0)} % (ajustable).</p>
      </MethodNote>
    </>
  );
}

function Histograma({ valores, umbral, medio }: { valores: number[]; umbral: number; medio: number }) {
  const opcion = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 8, top: 28, bottom: 4, containLabel: true },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, formatter: (p: any) => filaTooltip(p[0].color, `${p[0].dataIndex * 5}–${p[0].dataIndex * 5 + 5} %`, `${entero(p[0].value)} clientes`) },
    xAxis: { type: "category", data: valores.map((_, i) => `${i * 5}`), axisLabel: { formatter: (v: string) => (Number(v) % 20 === 0 ? `${v} %` : ""), interval: 0 } },
    yAxis: { type: "value" },
    series: [{
      type: "bar",
      barCategoryGap: "8%",
      itemStyle: { borderRadius: [3, 3, 0, 0] },
      data: valores.map((v, i) => {
        const centro = (i * 5 + 2.5) / 100;
        return { value: v, itemStyle: { color: centro >= umbral ? COLORS.peligro : centro >= medio ? COLORS.advertencia : COLORS.exito } };
      }),
      markLine: { silent: true, symbol: "none", lineStyle: { color: COLORS.ink700, type: "dashed" }, label: { formatter: `Umbral ${Math.round(umbral * 100)} %`, color: COLORS.ink700, position: "end" }, data: [{ xAxis: umbral * 20 - 0.5 }] },
    }],
  }), [valores, umbral, medio]);
  return (
    <>
      <Grafico opcion={opcion} alto={230} etiqueta={`Histograma de la probabilidad de abandono. Umbral de riesgo alto en ${Math.round(umbral * 100)} %.`} />
      <div className="mt-2 flex flex-wrap gap-4 text-caption text-ink-500">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-success-500" />Bajo (&lt; {Math.round(medio * 100)} %)</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-warning-500" />Medio</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-danger-500" />Alto (≥ {Math.round(umbral * 100)} %)</span>
      </div>
    </>
  );
}

function Comparacion({ r }: { r: ResumenClasificacion }) {
  const filas = Object.entries(r.modelos).sort((a, b) => b[1].auc_validacion - a[1].auc_validacion);
  return (
    <div className="overflow-x-auto rounded-md border border-line-200">
      <table className="w-full text-body-sm" aria-label="Comparación de modelos de clasificación">
        <thead className="bg-surface-100 text-overline rotulo text-ink-500">
          <tr>
            <th className="h-10 px-3 text-left">Modelo</th>
            <th className="px-3 text-right">AUC validación</th>
            <th className="px-3 text-right">AUC prueba</th>
            <th className="px-3 text-right">Recall</th>
            <th className="px-3 text-right">Precisión</th>
            <th className="px-3 text-right">F1</th>
          </tr>
        </thead>
        <tbody>
          {filas.map(([n, x]) => (
            <tr key={n} className={cn("h-11 border-t border-line-200", n === r.desplegado && "bg-primary-50")}>
              <td className="px-3 font-semibold text-ink-900">
                <span className="inline-flex items-center gap-2">
                  {n}
                  {n === r.desplegado ? <StatusBadge tono="info" icono={<Star className="size-3 fill-current" aria-hidden />}>Desplegado</StatusBadge> : null}
                  {n === r.mejor_validacion && n !== r.desplegado ? <StatusBadge tono="neutro">Mejor validación</StatusBadge> : null}
                </span>
              </td>
              <td className="px-3 text-right tabular">{metrica(x.auc_validacion)}</td>
              <td className="px-3 text-right font-semibold tabular">{metrica(x.auc)}</td>
              <td className="px-3 text-right tabular">{metrica(x.recall)}</td>
              <td className="px-3 text-right tabular">{metrica(x.precision)}</td>
              <td className="px-3 text-right tabular">{metrica(x.f1)}</td>
            </tr>
          ))}
          <tr className="h-11 border-t border-line-200 text-ink-500">
            <td className="px-3">Referencia: {r.referencia.nombre.toLowerCase()}</td>
            <td className="px-3 text-right">—</td>
            <td className="px-3 text-right tabular">{metrica(r.referencia.auc)}</td>
            <td className="px-3 text-right tabular">{metrica(r.referencia.recall)}</td>
            <td className="px-3 text-right">—</td>
            <td className="px-3 text-right">—</td>
          </tr>
        </tbody>
      </table>
      <p className="border-t border-line-200 px-3 py-2 text-caption text-ink-500">Recall, precisión y F1 con umbral de 50 %. La diferencia entre modelos de árboles es pequeña; todos superan la meta de AUC &gt; {numero(r.meta_auc, 2)}.</p>
    </div>
  );
}

function Matriz({ r }: { r: ResumenClasificacion }) {
  const m = r.prueba.matriz_confusion;
  const total = m.vp + m.fn + m.fp + m.vn;
  const celdas = [
    { fila: "Abandonó", col: "Predice abandono", n: m.vp, ok: true, nombre: "Detectados" },
    { fila: "Abandonó", col: "Predice que sigue", n: m.fn, ok: false, nombre: "No detectados" },
    { fila: "Siguió comprando", col: "Predice abandono", n: m.fp, ok: false, nombre: "Falsas alarmas" },
    { fila: "Siguió comprando", col: "Predice que sigue", n: m.vn, ok: true, nombre: "Correctos" },
  ];
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <div className="grid grid-cols-[auto_1fr_1fr] gap-2 text-body-sm">
          <span />
          <span className="text-center text-caption font-semibold text-ink-500">Predice abandono</span>
          <span className="text-center text-caption font-semibold text-ink-500">Predice que sigue</span>
          {["Abandonó", "Siguió comprando"].map((f) => (
            <div key={f} className="contents">
              <span className="flex items-center pr-2 text-caption font-semibold text-ink-500">Real: {f.toLowerCase()}</span>
              {celdas.filter((c) => c.fila === f).map((c) => (
                <div key={c.col} className={cn("rounded-md px-4 py-5 text-center", c.ok ? "bg-primary-50" : "bg-surface-100")}>
                  <p className="text-kpi font-bold text-ink-900 tabular">{entero(c.n)}</p>
                  <p className="text-caption text-ink-500">{c.nombre} · {pct((100 * c.n) / total, 0)}</p>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-2 text-body-sm text-ink-700 lg:col-span-5">
        <p>De {entero(m.vp + m.fn)} clientes que abandonaron en la prueba, el modelo detectó a <strong className="text-ink-900">{entero(m.vp)}</strong> ({pct((100 * m.vp) / (m.vp + m.fn), 0)}).</p>
        <p>De cada 100 clientes que marca como riesgo, <strong className="text-ink-900">{numero((100 * m.vp) / (m.vp + m.fp), 0)}</strong> efectivamente abandonaron.</p>
        <p className="text-caption text-ink-500">Umbral de 50 % sobre {entero(total)} clientes de prueba. Subir el umbral reduce las falsas alarmas a cambio de detectar menos.</p>
      </div>
    </div>
  );
}

function Curvas({ r }: { r: ResumenClasificacion }) {
  const roc = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 16, top: 36, bottom: 28, containLabel: true },
    legend: { data: [r.desplegado, "Azar"] },
    tooltip: { trigger: "axis", formatter: (p: any) => `Falsas alarmas ${pct(p[0].value[0] * 100, 0)}<br/>Detectados ${pct(p[0].value[1] * 100, 0)}` },
    xAxis: { type: "value", min: 0, max: 1, name: "Tasa de falsas alarmas", nameLocation: "middle", nameGap: 26, axisLabel: { formatter: (v: number) => `${v * 100} %` } },
    yAxis: { type: "value", min: 0, max: 1, axisLabel: { formatter: (v: number) => `${v * 100} %` } },
    series: [
      { name: r.desplegado, type: "line", showSymbol: false, data: r.prueba.roc.fpr.map((x, i) => [x, r.prueba.roc.tpr[i]]), lineStyle: { color: COLORS.primary, width: 2 }, itemStyle: { color: COLORS.primary }, areaStyle: { color: COLORS.primary, opacity: 0.08 } },
      { name: "Azar", type: "line", showSymbol: false, data: [[0, 0], [1, 1]], lineStyle: { color: COLORS.line300, type: "dashed", width: 1.5 }, itemStyle: { color: COLORS.line300 } },
    ],
  }), [r]);
  const prc = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 16, top: 36, bottom: 28, containLabel: true },
    legend: { data: [r.desplegado, "Tasa base"] },
    tooltip: { trigger: "axis", formatter: (p: any) => `Recall ${pct(p[0].value[0] * 100, 0)}<br/>Precisión ${pct(p[0].value[1] * 100, 0)}` },
    xAxis: { type: "value", min: 0, max: 1, name: "Recall", nameLocation: "middle", nameGap: 26, axisLabel: { formatter: (v: number) => `${v * 100} %` } },
    yAxis: { type: "value", min: 0, max: 1, axisLabel: { formatter: (v: number) => `${v * 100} %` } },
    series: [
      { name: r.desplegado, type: "line", showSymbol: false, data: r.prueba.pr.recall.map((x, i) => [x, r.prueba.pr.precision[i]]), lineStyle: { color: COLORS.primary, width: 2 }, itemStyle: { color: COLORS.primary } },
      { name: "Tasa base", type: "line", showSymbol: false, data: [[0, r.datos.tasa_abandono_pct / 100], [1, r.datos.tasa_abandono_pct / 100]], lineStyle: { color: COLORS.line300, type: "dashed", width: 1.5 }, itemStyle: { color: COLORS.line300 } },
    ],
  }), [r]);
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div>
        <h3 className="text-h3 font-semibold">Curva ROC · AUC {metrica(r.modelos[r.desplegado].auc)}</h3>
        <Grafico opcion={roc} alto={280} etiqueta={`Curva ROC del modelo ${r.desplegado}, AUC ${metrica(r.modelos[r.desplegado].auc)}, por encima de la diagonal del azar.`} />
      </div>
      <div>
        <h3 className="text-h3 font-semibold">Curva precisión-recall · AP {metrica(r.modelos[r.desplegado].pr_auc)}</h3>
        <Grafico opcion={prc} alto={280} etiqueta="Curva de precisión frente a recall del modelo de abandono." />
      </div>
    </div>
  );
}
