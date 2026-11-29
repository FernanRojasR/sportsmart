import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { EChartsOption } from "echarts";
import { Minus, ScrollText, Star } from "lucide-react";
import { useApi, usePost } from "@/api/hooks";
import type { AnalisisTexto, ResumenTextos } from "@/api/tipos";
import { PageHeader } from "@/components/layout/PageHeader";
import { FilaKpi, KpiCard } from "@/components/KpiCard";
import { ChartCard } from "@/components/ChartCard";
import { EmptyState, ErrorState, EsqueletoPagina, MethodNote } from "@/components/Avisos";
import { SentimientoBadge, StatusBadge } from "@/components/Insignias";
import { AreaTexto, Boton, PanelPestana, Pestanas, Segmentado, Tarjeta, TituloTarjeta } from "@/components/ui";
import { Grafico } from "@/charts/Grafico";
import { COLORS, filaTooltip } from "@/charts/theme";
import { entero, mes, mesCorto, metrica, numero, pct } from "@/lib/format";
import { FECHA_CORTE } from "@/lib/umbrales";
import { useParametro } from "@/lib/useParametro";
import { cn } from "@/lib/cn";

const ASPECTOS = ["Entrega", "Calidad", "Talla", "Precio", "Atención"] as const;
const COLOR_ASPECTO: Record<string, string> = { Entrega: COLORS.accent, Calidad: COLORS.primary, Talla: COLORS.violeta, Precio: COLORS.agua, Atención: COLORS.primary900 };
const MAX = 1000;

type Tab = "analizar" | "temas" | "tendencia";

export default function Opiniones() {
  const { data, error, isLoading, refetch } = useApi<ResumenTextos>("/api/textos/resumen");
  const [tab, setTab] = useParametro("tab", "analizar");
  return (
    <>
      <PageHeader titulo="Opiniones de clientes" pregunta="¿Qué opinan los clientes y qué les molesta?" />
      <Pestanas etiqueta="Vistas de opiniones" activa={tab as Tab} alCambiar={(t) => setTab(t)} pestanas={[{ id: "analizar", texto: "Analizar comentario" }, { id: "temas", texto: "Temas" }, { id: "tendencia", texto: "Tendencia" }]} />
      <div className="pt-6">
        {isLoading ? <EsqueletoPagina /> : error || !data ? <ErrorState error={error} reintentar={refetch} /> : (
          <>
            {tab === "temas" ? <PanelPestana id="temas"><Temas t={data} /></PanelPestana> : tab === "tendencia" ? <PanelPestana id="tendencia"><Tendencia t={data} /></PanelPestana> : <PanelPestana id="analizar"><Analizar t={data} /></PanelPestana>}
            <MethodNote className="mt-6" resumen={`${data.sentimiento.modelo} · F1 ${metrica(data.sentimiento.f1_macro)} en prueba`}>
              <p><strong>Sentimiento:</strong> TF-IDF de palabras y pares de palabras, con regresión logística entrenada con la puntuación (4 o 5 estrellas = positivo; 1 o 2 = negativo). F1 macro de {metrica(data.sentimiento.f1_macro)} frente a {metrica(data.sentimiento.referencia_f1_macro)} de la {data.sentimiento.referencia_nombre.toLowerCase()} (meta &gt; {numero(data.sentimiento.meta_f1, 2)}).</p>
              <p><strong>Partición:</strong> {entero(data.sentimiento.entrenamiento)} opiniones para entrenar y {entero(data.sentimiento.prueba)} para probar, sin repetir el mismo texto en ambas ({data.sentimiento.textos_compartidos} compartidos). {data.sentimiento.advertencia}</p>
              <p><strong>Aspectos:</strong> cada comentario se divide en cláusulas (por puntos, comas y «pero») y cada cláusula se asigna a un aspecto con un diccionario; su sentimiento lo da el mismo modelo.</p>
              <p><strong>Temas:</strong> NMF sobre TF-IDF identifica {data.temas_nmf.length} temas: {data.temas_nmf.map((x) => `${x.aspecto.toLowerCase()} (${x.terminos.slice(0, 3).join(", ")})`).join("; ")}.</p>
            </MethodNote>
          </>
        )}
      </div>
    </>
  );
}

function Analizar({ t }: { t: ResumenTextos }) {
  const [texto, setTexto] = useState(t.ejemplos.Mixto);
  const analizar = usePost<{ texto: string }, AnalisisTexto>("/api/textos/analizar");
  const r = analizar.data;
  const valido = texto.trim().length >= 5;
  const cambiado = r && analizar.variables?.texto !== texto;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <Tarjeta className="p-6 lg:col-span-7">
        <TituloTarjeta titulo="Escribe o pega un comentario" subtitulo="El modelo detecta el sentimiento general y el de cada aspecto mencionado" />
        <label htmlFor="comentario" className="sr-only">Comentario</label>
        <AreaTexto id="comentario" value={texto} maxLength={MAX} onChange={(e) => setTexto(e.target.value)} className="w-full text-body" placeholder="Por ejemplo: Las zapatillas son cómodas, pero el envío se demoró." />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-caption text-ink-500">Ejemplos:</span>
            {(["Positivo", "Negativo", "Mixto"] as const).map((k) => (
              <Boton key={k} tam="compacto" onClick={() => { setTexto(t.ejemplos[k]); analizar.mutate({ texto: t.ejemplos[k] }); }}>{k}</Boton>
            ))}
          </div>
          <span className={cn("text-caption tabular", texto.length > MAX * 0.9 ? "text-warning-700" : "text-ink-500")}>{entero(texto.length)} / {entero(MAX)}</span>
        </div>
        <div className="mt-4 flex justify-end">
          <Boton variante="primario" tam="grande" disabled={!valido} cargando={analizar.isPending} textoCargando="Analizando…" onClick={() => analizar.mutate({ texto })} title={!valido ? "Escribe al menos 5 caracteres" : undefined}>
            Analizar comentario
          </Boton>
        </div>
        {analizar.error ? <div className="mt-4"><ErrorState error={analizar.error} titulo="No pudimos analizar el comentario" /></div> : null}
        {r && analizar.variables ? (
          <div className="mt-6 border-t border-line-200 pt-5">
            <p className="text-body-sm font-semibold text-ink-900">Texto resaltado {cambiado ? <span className="font-normal text-ink-500">(del último análisis)</span> : null}</p>
            <p className="mt-2 rounded-md bg-surface-50 p-4 text-body leading-8 text-ink-900"><Resaltado texto={analizar.variables.texto} marcas={r.resaltado} /></p>
            <p className="mt-2 flex flex-wrap gap-4 text-caption text-ink-500">
              <span><span className="font-semibold text-success-700 underline decoration-2 underline-offset-4">subrayado verde</span>: positivo</span>
              <span><span className="font-semibold text-danger-700 underline decoration-2 underline-offset-4">subrayado rojo</span>: negativo</span>
              <span><strong className="text-ink-900">negrita</strong>: aspecto</span>
            </p>
          </div>
        ) : null}
      </Tarjeta>

      <Tarjeta className="p-6 lg:col-span-5" aria-live="polite">
        <TituloTarjeta titulo="Resultado" />
        {!r ? (
          <EmptyState titulo="Todavía no hay resultado" descripcion="Presiona «Analizar comentario» o elige un ejemplo." icono={<ScrollText className="size-10" aria-hidden />} />
        ) : (
          <div className="space-y-5">
            <div>
              <p className="text-overline rotulo text-ink-500">Sentimiento general</p>
              <div className="mt-2 flex items-center gap-3">
                <span className="text-[24px]"><SentimientoBadge sentimiento={r.sentimiento} /></span>
                <span className="text-h2 font-bold text-ink-900 tabular">{r.puntaje > 0 ? "+" : ""}{numero(r.puntaje, 2)}</span>
                <span className="text-caption text-ink-500">de −1 (negativo) a +1 (positivo)</span>
              </div>
            </div>
            <div>
              <p className="text-overline rotulo text-ink-500">Aspectos detectados</p>
              <ul className="mt-2 divide-y divide-line-200">
                {ASPECTOS.map((a) => {
                  const x = r.aspectos[a];
                  return (
                    <li key={a} className="flex h-10 items-center justify-between">
                      <span className={cn("text-body-sm", x ? "font-semibold text-ink-900" : "text-ink-500")}>{a}</span>
                      {x ? <SentimientoBadge sentimiento={x.sentimiento} /> : <span className="inline-flex items-center gap-1 text-caption text-ink-500"><Minus className="size-3.5" aria-hidden /> no mencionado</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
            <div>
              <p className="text-overline rotulo text-ink-500">Términos clave</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {r.terminos_clave.map((x) => <StatusBadge key={x.termino} tono={x.peso > 0 ? "exito" : "peligro"}>{x.termino.replace("no_", "no ")}</StatusBadge>)}
              </div>
            </div>
            {r.id_log ? (
              <Link to={`/modelos/auditoria?resaltar=${r.id_log}`} className="inline-flex items-center gap-1.5 rounded-full bg-surface-100 px-3 py-1 text-caption font-medium text-ink-700 hover:bg-primary-50 hover:text-primary-700">
                <ScrollText className="size-3.5" aria-hidden /> Registrado en auditoría (n.° {r.id_log}) · {numero(r.ms, 1)} ms
              </Link>
            ) : null}
          </div>
        )}
      </Tarjeta>
    </div>
  );
}

function Resaltado({ texto, marcas }: { texto: string; marcas: AnalisisTexto["resaltado"] }) {
  const partes: React.ReactNode[] = [];
  let i = 0;
  marcas.forEach((m, k) => {
    if (m.inicio > i) partes.push(texto.slice(i, m.inicio));
    const t = texto.slice(m.inicio, m.fin);
    partes.push(
      m.tipo === "aspecto" ? <strong key={k} className="font-bold text-ink-900" title={`Aspecto: ${m.aspecto}`}>{t}</strong>
        : <span key={k} className={cn("font-semibold underline decoration-2 underline-offset-4", m.tipo === "positivo" ? "text-success-700 decoration-success-500" : "text-danger-700 decoration-danger-500")} title={m.tipo === "positivo" ? "Positivo" : "Negativo"}>{t}</span>,
    );
    i = m.fin;
  });
  partes.push(texto.slice(i));
  return <>{partes}</>;
}

function Temas({ t }: { t: ResumenTextos }) {
  const e = t.estrellas;
  const total = Object.values(e).reduce((a, b) => a + b, 0);
  const pos = e["4"] + e["5"], neu = e["3"], neg = e["1"] + e["2"];
  const [sel, setSel] = useParametro("aspecto", t.aspecto_mas_negativo);
  const [estrellas, setEstrellas] = useState(1);
  const tema = t.temas.find((x) => x.aspecto === sel) ?? t.temas[0];
  const temas = [...t.temas].sort((a, b) => a.menciones - b.menciones);

  const opTemas = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 28, top: 32, bottom: 4, containLabel: true },
    legend: { data: ["Negativas", "Neutras", "Positivas"] },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, formatter: (p: any) => `<b>${p[0].name}</b>${p.map((x: any) => filaTooltip(x.color, x.seriesName, entero(x.value))).join("")}` },
    xAxis: { type: "value", axisLabel: { formatter: (v: number) => entero(v) } },
    yAxis: { type: "category", data: temas.map((x) => x.aspecto), axisLabel: { color: COLORS.ink700, fontSize: 13, fontWeight: 600 } },
    series: [
      { name: "Negativas", type: "bar", stack: "t", barWidth: 22, itemStyle: { color: COLORS.peligro }, data: temas.map((x) => x.negativas) },
      { name: "Neutras", type: "bar", stack: "t", itemStyle: { color: COLORS.line300 }, data: temas.map((x) => x.neutras) },
      { name: "Positivas", type: "bar", stack: "t", itemStyle: { color: COLORS.exito, borderRadius: [0, 3, 3, 0] }, data: temas.map((x) => x.positivas) },
    ],
  }), [t]);

  const terminos = (t.terminos_por_puntuacion[String(estrellas)] ?? []).filter((x) => x.termino !== "no").slice(0, 7).reverse();
  const opTerm = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 48, top: 4, bottom: 4, containLabel: true },
    xAxis: { type: "value", show: false },
    yAxis: { type: "category", data: terminos.map((x) => x.termino.replace("no_", "no ")), axisLine: { show: false }, axisLabel: { color: COLORS.ink700, fontSize: 13 } },
    tooltip: { trigger: "item", formatter: (p: any) => `<b>${p.name}</b><br/>Peso TF-IDF medio ${numero(p.value, 3)}` },
    series: [{ type: "bar", barWidth: 16, data: terminos.map((x) => x.peso), itemStyle: { color: estrellas <= 2 ? COLORS.peligro : estrellas === 3 ? COLORS.line300 : COLORS.exito }, label: { show: true, position: "right", formatter: (p: any) => numero(p.value, 3), color: COLORS.ink700, fontSize: 12 } }],
  }), [terminos, estrellas]);

  return (
    <>
      <FilaKpi>
        <KpiCard etiqueta="Positivas (4 y 5 estrellas)" valor={pct((100 * pos) / total)} contexto={`${entero(pos)} opiniones`} />
        <KpiCard etiqueta="Neutras (3 estrellas)" valor={pct((100 * neu) / total)} contexto={`${entero(neu)} opiniones`} />
        <KpiCard etiqueta="Negativas (1 y 2 estrellas)" valor={pct((100 * neg) / total)} contexto={`${entero(neg)} opiniones`} />
        <KpiCard etiqueta="Con comentario" valor={entero(t.datos.con_comentario)} contexto={`De ${entero(t.datos.opiniones)} · puntuación media ${numero(t.datos.puntuacion_media, 2)}`} />
      </FilaKpi>
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard titulo={`${t.aspecto_mas_negativo} es el tema con más menciones negativas`} subtitulo="Menciones por aspecto y sentimiento; haz clic en una barra para ver ejemplos" fuente={`Reclamos en atención: ${Object.entries(t.reclamos_atencion).slice(0, 3).map(([k, v]) => `${k.toLowerCase()} (${entero(v)})`).join(", ")}`} nombreArchivo="temas_opiniones"
          datos={{ columnas: ["Aspecto", "Menciones", "Negativas", "% negativas"], filas: t.temas.map((x) => [x.aspecto, entero(x.menciones), entero(x.negativas), pct(x.pct_negativas)]) }}>
          <Grafico opcion={opTemas} alto={260} etiqueta={`Menciones por aspecto; ${t.aspecto_mas_negativo} tiene más menciones negativas.`} eventos={{ click: (p: any) => setSel(p.name) }} />
        </ChartCard>
        <ChartCard titulo="Términos por puntuación" subtitulo="Peso TF-IDF medio de cada término en las opiniones con esa puntuación" nombreArchivo={`terminos_${estrellas}_estrellas`}
          acciones={<Segmentado tam="compacto" etiqueta="Puntuación" valor={estrellas} alCambiar={setEstrellas} opciones={[1, 2, 3, 4, 5].map((n) => ({ valor: n, texto: <span className="inline-flex items-center gap-0.5" aria-label={`${n} estrellas`}>{n}<Star className="size-3 fill-current" aria-hidden /></span> }))} />}
          fuente="Los términos se muestran sin tildes, como los procesa el modelo">
          <Grafico opcion={opTerm} alto={260} etiqueta={`Términos más característicos en opiniones de ${estrellas} estrellas.`} />
        </ChartCard>
      </div>
      <Tarjeta className="mt-6 p-6">
        <TituloTarjeta titulo={`Comentarios de ejemplo: ${tema.aspecto}`} subtitulo={`${entero(tema.menciones)} menciones · ${pct(tema.pct_negativas)} negativas`}
          acciones={<Segmentado tam="compacto" etiqueta="Aspecto" valor={tema.aspecto} alCambiar={(a) => setSel(a)} opciones={t.temas.map((x) => ({ valor: x.aspecto, texto: x.aspecto }))} />} />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {[{ titulo: "Lo que molesta", lista: tema.ejemplos_negativos, s: "Negativo" }, { titulo: "Lo que gusta", lista: tema.ejemplos_positivos, s: "Positivo" }].map((b) => (
            <div key={b.titulo}>
              <p className="mb-2 flex items-center gap-2 text-body-sm font-semibold text-ink-900">{b.titulo} <SentimientoBadge sentimiento={b.s} /></p>
              <ul className="space-y-2">{b.lista.map((c) => <li key={c} className="rounded-md border border-line-200 bg-surface-50 px-3 py-2 text-body-sm text-ink-900">«{c}»</li>)}</ul>
            </div>
          ))}
        </div>
      </Tarjeta>
    </>
  );
}

function Tendencia({ t }: { t: ResumenTextos }) {
  const idx = t.tendencia.meses.map((m, i) => [m, i] as const).filter(([m]) => m <= FECHA_CORTE.slice(0, 7));
  const meses = idx.map(([m]) => m);
  const ultimo = idx.at(-1)![1];
  const opcion = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 16, top: 40, bottom: 8, containLabel: true },
    legend: { data: ["Todas las opiniones", ...ASPECTOS] },
    tooltip: { trigger: "axis", formatter: (p: any) => `<div style="font-weight:600;margin-bottom:4px">${mes(p[0].axisValue)}</div>${p.filter((x: any) => x.value !== null).map((x: any) => filaTooltip(x.color, x.seriesName, pct(x.value))).join("")}` },
    xAxis: { type: "category", data: meses, axisLabel: { formatter: (v: string) => (v.endsWith("-01") ? v.slice(0, 4) : ""), interval: 0 } },
    yAxis: { type: "value", axisLabel: { formatter: (v: number) => `${v} %` } },
    series: [
      { name: "Todas las opiniones", type: "line", showSymbol: false, data: idx.map(([, i]) => t.tendencia.negativas_pct[i]), lineStyle: { width: 3, color: COLORS.ink900 }, itemStyle: { color: COLORS.ink900 } },
      ...ASPECTOS.map((a) => ({ name: a, type: "line" as const, showSymbol: false, data: idx.map(([, i]) => t.tendencia.por_aspecto[a]?.[i] ?? null), lineStyle: { width: 1.5, color: COLOR_ASPECTO[a] }, itemStyle: { color: COLOR_ASPECTO[a] } })),
    ],
  }), [t]);
  const actual = t.tendencia.negativas_pct[ultimo];
  const media = idx.reduce((a, [, i]) => a + t.tendencia.negativas_pct[i], 0) / idx.length;
  return (
    <ChartCard
      titulo={`Las opiniones negativas o mixtas se mantienen cerca del ${pct(media, 0)}`}
      subtitulo={`Porcentaje de opiniones negativas por mes, en total y por aspecto · último mes: ${pct(actual)}`}
      fuente="Por aspecto: porcentaje de las menciones de ese aspecto que son negativas"
      nombreArchivo="tendencia_negativas"
      datos={{ columnas: ["Mes", "Todas", ...ASPECTOS], filas: idx.map(([m, i]) => [mesCorto(m), pct(t.tendencia.negativas_pct[i]), ...ASPECTOS.map((a) => pct(t.tendencia.por_aspecto[a]?.[i] ?? null))]) }}
    >
      <Grafico opcion={opcion} alto={360} etiqueta="Tendencia mensual del porcentaje de opiniones negativas, en total y por aspecto." />
    </ChartCard>
  );
}
