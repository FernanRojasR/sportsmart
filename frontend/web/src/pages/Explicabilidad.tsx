import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import type { EChartsOption } from "echarts";
import { ArrowRight, RotateCcw, ScrollText } from "lucide-react";
import { toast } from "sonner";
import { apiPost, type ApiError } from "@/api/client";
import { useApi, useMeta, usePost } from "@/api/hooks";
import type { ExplicacionLime, GlobalAbandono, GlobalRegresion, Prediccion } from "@/api/tipos";
import { PageHeader } from "@/components/layout/PageHeader";
import { ChartCard } from "@/components/ChartCard";
import { EmptyState, ErrorState, EsqueletoPagina, InsightCallout, MethodNote } from "@/components/Avisos";
import { NivelBadge } from "@/components/Insignias";
import { Boton, Deslizador, Entrada, Segmentado, Selector, Tarjeta, TituloTarjeta } from "@/components/ui";
import { Grafico } from "@/charts/Grafico";
import { BarrasImportancia } from "@/charts/Importancia";
import { ShapWaterfall, lecturaShap } from "@/charts/ShapWaterfall";
import { COLORS } from "@/charts/theme";
import { numero, pct, pp } from "@/lib/format";
import { negocio, valorVariable } from "@/lib/variables";
import { useParametro } from "@/lib/useParametro";
import { cn } from "@/lib/cn";

export default function Explicabilidad() {
  const [modelo, setModelo] = useParametro("modelo", "clasificacion");
  return (
    <>
      <PageHeader
        titulo="Explicabilidad"
        pregunta="¿Por qué los modelos predicen lo que predicen?"
        acciones={<Segmentado etiqueta="Modelo" valor={modelo} alCambiar={(m) => setModelo(m)} opciones={[{ valor: "clasificacion", texto: "Abandono" }, { valor: "regresion", texto: "Ventas por producto" }]} />}
      />
      {modelo === "regresion" ? <Regresion /> : <Abandono />}
    </>
  );
}

// ------------------------------------------------------------------ Modelo de abandono

function Abandono() {
  const g = useApi<GlobalAbandono>("/api/explicabilidad/global?modelo=clasificacion");
  if (g.isLoading) return <EsqueletoPagina />;
  if (g.error || !g.data) return <ErrorState error={g.error} reintentar={g.refetch} />;
  return <ContenidoAbandono g={g.data} />;
}

function ContenidoAbandono({ g }: { g: GlobalAbandono }) {
  const variables = Object.keys(g.beeswarm);
  const [variable, setVariable] = useState(variables[0]);
  return (
    <>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard titulo={`${negocio(Object.keys(g.importancia_global)[0])} es la variable que más pesa`} subtitulo="Importancia global: valor SHAP absoluto medio en la partición de prueba" fuente={`Probabilidad base del modelo ${pct(g.base_probabilidad * 100)}`} nombreArchivo="shap_global"
          datos={{ columnas: ["Variable", "SHAP medio", "Importancia nativa"], filas: Object.entries(g.importancia_global).map(([k, v]) => [negocio(k), numero(v, 3), numero(g.importancia_nativa[k] ?? 0, 3)]) }}>
          <BarrasImportancia valores={g.importancia_global} n={10} alto={330} etiqueta="Importancia global de las variables según SHAP." />
        </ChartCard>
        <ChartCard
          titulo="Efecto de cada valor en el riesgo"
          subtitulo="Cada punto es un cliente de prueba: valor de la variable frente a su efecto SHAP (positivo sube el riesgo)"
          fuente="Gráfico de dependencia SHAP con 300 clientes de la prueba"
          nombreArchivo={`dependencia_${variable}`}
        >
          <Selector etiqueta="Variable" etiquetaVisible value={variable} alCambiar={setVariable} opciones={variables.map((v) => ({ valor: v, texto: negocio(v) }))} className="mb-2" />
          <Dependencia datos={g.beeswarm[variable]} variable={variable} />
        </ChartCard>
      </div>
      <ExplicarCaso g={g} />
      <MethodNote className="mt-6" resumen="SHAP TreeExplainer (exacto en XGBoost) · LIME tabular · importancia nativa">
        <p><strong>SHAP</strong> reparte la diferencia entre la probabilidad base del modelo y la del cliente entre sus variables. Se calcula con el algoritmo TreeSHAP exacto de XGBoost (en escala logit) y se convierte a puntos porcentuales de forma proporcional, para que la suma cuadre.</p>
        <p><strong>LIME</strong> genera 1 500 clientes parecidos (perturbando cada variable una desviación típica), obtiene su probabilidad y ajusta un modelo lineal ponderado por cercanía. Sus pesos indican cuántos puntos cambia el riesgo por una desviación de cambio en cada variable.</p>
        <p>La importancia nativa de XGBoost (ganancia) se incluye en «Ver datos» de la importancia global para compararla con SHAP.</p>
      </MethodNote>
    </>
  );
}

function Dependencia({ datos, variable }: { datos: { shap: number[]; valor: (number | null)[] }; variable: string }) {
  const opcion = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 16, top: 16, bottom: 28, containLabel: true },
    tooltip: { trigger: "item", formatter: (p: any) => `${negocio(variable)}: ${valorVariable(variable, p.value[0])}<br/>Efecto SHAP: ${numero(p.value[1], 3)}` },
    xAxis: { type: "value", name: negocio(variable), nameLocation: "middle", nameGap: 28, nameTextStyle: { color: COLORS.ink500 }, scale: true, splitLine: { show: false }, axisLine: { show: true, lineStyle: { color: COLORS.line300 } } },
    yAxis: { type: "value", name: "", axisLabel: { formatter: (v: number) => numero(v, 1) } },
    series: [{ type: "scatter", symbolSize: 7, data: datos.valor.map((v, i) => (v === null ? null : { value: [v, datos.shap[i]], itemStyle: { color: datos.shap[i] >= 0 ? COLORS.shapPos : COLORS.shapNeg, opacity: 0.6 } })).filter(Boolean) as any[],
      markLine: { silent: true, symbol: "none", lineStyle: { color: COLORS.ink500, type: "dashed" }, label: { show: false }, data: [{ yAxis: 0 }] } }],
  }), [datos, variable]);
  return <Grafico opcion={opcion} alto={290} etiqueta={`Dependencia SHAP de ${negocio(variable)}: puntos rojos suben el riesgo y azules lo bajan.`} />;
}

const SIMULABLES = ["recencia", "frecuencia_180d", "intervalo_medio", "pct_retraso"] as const;
const PASO: Record<string, number> = { recencia: 1, frecuencia_180d: 1, intervalo_medio: 1, pct_retraso: 0.01 };

function ExplicarCaso({ g }: { g: GlobalAbandono }) {
  const meta = useMeta();
  const [param, setParam] = useParametro("cliente");
  const [entrada, setEntrada] = useState(param);
  const [metodo, setMetodo] = useState<"shap" | "lime">("shap");
  const cliente = (param || meta.data?.ejemplos.riesgo_alto || "").toUpperCase();
  useEffect(() => { if (!entrada && cliente) setEntrada(cliente); }, [cliente]);

  const shap = useQuery<Prediccion, ApiError>({ queryKey: ["explicar-shap", cliente], enabled: Boolean(cliente), staleTime: Infinity, retry: false,
    queryFn: () => apiPost<Prediccion>("/api/explicabilidad/local", { cliente_id: cliente, metodo: "shap" }) });
  const lime = useQuery<ExplicacionLime, ApiError>({ queryKey: ["explicar-lime", cliente], enabled: Boolean(cliente) && metodo === "lime", staleTime: Infinity, retry: false,
    queryFn: () => apiPost<ExplicacionLime>("/api/explicabilidad/local", { cliente_id: cliente, metodo: "lime" }) });

  const explicar = () => { if (entrada.trim()) setParam(entrada.trim().toUpperCase()); };

  return (
    <>
      <Tarjeta className="mt-6 p-6">
        <TituloTarjeta titulo="Explicar un caso" subtitulo="Elige un comprador activo y el método de explicación" />
        <form onSubmit={(e) => { e.preventDefault(); explicar(); }} className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="cliente" className="text-body-sm font-semibold text-ink-900">Cliente</label>
            <Entrada id="cliente" value={entrada} onChange={(e) => setEntrada(e.target.value)} className="mt-1.5 block w-40 font-mono uppercase" placeholder="C08974" />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-body-sm font-semibold text-ink-900">Método</span>
            <Segmentado etiqueta="Método de explicación" valor={metodo} alCambiar={setMetodo} opciones={[{ valor: "shap", texto: "SHAP" }, { valor: "lime", texto: "LIME" }]} />
          </div>
          <Boton variante="primario" type="submit" className="h-10" disabled={!entrada.trim()}>Explicar</Boton>
          {cliente ? <Link to={`/clientes/${cliente}`} className="ml-auto inline-flex items-center gap-1 text-body-sm font-medium text-primary-700 hover:underline">Ver ficha 360° <ArrowRight className="size-4" aria-hidden /></Link> : null}
        </form>

        <div className="mt-6">
          {shap.isLoading ? <EsqueletoPagina /> : shap.error ? (
            shap.error.status === 404 || shap.error.status === 422 ? <EmptyState titulo={shap.error.message} descripcion="Prueba con otro código; el buscador superior (Ctrl + K) muestra si el cliente es activo." /> : <ErrorState error={shap.error} reintentar={() => shap.refetch()} />
          ) : shap.data ? (
            <>
              <InsightCallout titulo="Lectura">{lecturaShap(shap.data)}</InsightCallout>
              <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className={metodo === "lime" ? "lg:col-span-7" : "lg:col-span-12"}>
                  <div className="mb-2 flex items-center gap-3">
                    <h3 className="text-h3 font-semibold">SHAP · {shap.data.cliente_id}</h3>
                    <NivelBadge nivel={shap.data.nivel} />
                    {shap.data.id_log ? <Link to={`/modelos/auditoria?resaltar=${shap.data.id_log}`} className="inline-flex items-center gap-1 text-caption text-ink-500 hover:text-primary-700"><ScrollText className="size-3.5" aria-hidden />Auditoría n.° {shap.data.id_log}</Link> : null}
                  </div>
                  <ShapWaterfall e={shap.data} clienteId={shap.data.cliente_id} />
                </div>
                {metodo === "lime" ? (
                  <div className="lg:col-span-5">
                    <h3 className="mb-2 text-h3 font-semibold">LIME · pesos locales</h3>
                    {lime.isLoading ? <EsqueletoPagina /> : lime.error ? <ErrorState error={lime.error} /> : lime.data ? <Lime l={lime.data} /> : null}
                  </div>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
      </Tarjeta>
      {shap.data ? <Simulador base={shap.data} g={g} /> : null}
    </>
  );
}

function Lime({ l }: { l: ExplicacionLime }) {
  const filas = [...l.pesos].reverse();
  const opcion = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 56, top: 4, bottom: 4, containLabel: true },
    tooltip: { trigger: "item", formatter: (p: any) => { const f = filas[p.dataIndex]; return `<b>${negocio(f.variable)}</b> = ${valorVariable(f.variable, f.valor)}<br/>${pp(f.pp_por_desviacion, 1)} por una desviación de aumento`; } },
    xAxis: { type: "value", axisLabel: { formatter: (v: number) => `${v} pp` } },
    yAxis: { type: "category", data: filas.map((f) => negocio(f.variable)), axisLine: { show: false }, axisLabel: { color: COLORS.ink700, fontSize: 12, width: 170, overflow: "truncate" } },
    series: [{ type: "bar", barWidth: 14, data: filas.map((f) => ({ value: f.pp_por_desviacion, itemStyle: { color: f.pp_por_desviacion >= 0 ? COLORS.shapPos : COLORS.shapNeg, borderRadius: 3 } })), label: { show: true, position: "right", formatter: (p: any) => pp(p.value, 1), fontSize: 11, color: COLORS.ink700 } }],
  }), [l]);
  return (
    <>
      <Grafico opcion={opcion} alto={filas.length * 32 + 16} etiqueta="Pesos locales de LIME para el cliente." />
      <p className="mt-2 text-caption text-ink-500">Ajuste local R² {numero(l.r2_local, 3)} con {numero(l.muestras, 0)} clientes simulados. Si sube la variable, el riesgo cambia en esos puntos.</p>
    </>
  );
}

function Simulador({ base, g }: { base: Prediccion; g: GlobalAbandono }) {
  const original = useMemo(() => Object.fromEntries(SIMULABLES.map((v) => [v, base.variables[v] ?? g.rangos[v]?.["50%"] ?? 0])), [base]);
  const [valores, setValores] = useState<Record<string, number>>(original as Record<string, number>);
  const [deb, setDeb] = useState(valores);
  useEffect(() => setValores(original as Record<string, number>), [original]);
  useEffect(() => { const t = setTimeout(() => setDeb(valores), 300); return () => clearTimeout(t); }, [valores]);
  const cambios = Object.fromEntries(Object.entries(deb).filter(([k, v]) => v !== original[k]));
  const hay = Object.keys(cambios).length > 0;
  const sim = useQuery<Prediccion, ApiError>({ queryKey: ["simular", base.cliente_id, cambios], enabled: hay, staleTime: Infinity, placeholderData: (p) => p,
    queryFn: () => apiPost<Prediccion>("/api/clasificacion/predecir", { cliente_id: base.cliente_id, cambios, registrar: false }) });
  const registrar = usePost<{ cliente_id: string; cambios: Record<string, number> }, Prediccion>("/api/clasificacion/predecir");
  const nuevo = hay ? sim.data?.probabilidad ?? base.probabilidad : base.probabilidad;
  const delta = nuevo - base.probabilidad;
  const maxDe = (v: string) => (v === "pct_retraso" ? 1 : Math.min(g.rangos[v]?.max ?? 100, v === "intervalo_medio" ? 180 : 999));

  return (
    <Tarjeta className="mt-6 p-6">
      <TituloTarjeta titulo="Simulador «¿y si…?»" subtitulo={`Cambia el comportamiento de ${base.cliente_id} y mira cómo cambia su riesgo`}
        acciones={<Boton tam="compacto" variante="fantasma" disabled={!hay} onClick={() => setValores(original as Record<string, number>)}><RotateCcw className="size-3.5" aria-hidden /> Restablecer</Boton>} />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-8">
          {SIMULABLES.map((v) => (
            <Deslizador key={v} etiqueta={negocio(v)} valor={valores[v]} min={0} max={maxDe(v)} paso={PASO[v]} alCambiar={(x) => setValores((s) => ({ ...s, [v]: x }))}
              formato={(x) => `${valorVariable(v, x)}${x !== original[v] ? ` (antes ${valorVariable(v, original[v] as number)})` : ""}`} />
          ))}
        </div>
        <div className="flex flex-col items-center justify-center rounded-lg bg-surface-100 p-5 text-center lg:col-span-4" aria-live="polite">
          <p className="text-overline rotulo text-ink-500">Riesgo de abandono</p>
          <p className="mt-2 text-display font-bold text-ink-900 tabular">
            <span className={cn(hay && "text-ink-500 line-through decoration-2")}>{numero(base.probabilidad, 0)} %</span>
            {hay ? <> <ArrowRight className="inline size-6 align-middle text-ink-400" aria-hidden /> {numero(nuevo, 0)} %</> : null}
          </p>
          {hay ? <p className={cn("mt-1 text-body-sm font-semibold", delta < 0 ? "text-success-700" : "text-danger-700")}>{pp(delta, 1)}</p> : <p className="mt-1 text-body-sm text-ink-500">Mueve un control para simular</p>}
          <div className="mt-2"><NivelBadge nivel={hay ? sim.data?.nivel ?? base.nivel : base.nivel} /></div>
          <Boton className="mt-4" tam="compacto" disabled={!hay} cargando={registrar.isPending}
            onClick={() => registrar.mutate({ cliente_id: base.cliente_id, cambios }, { onSuccess: (r) => toast.success(`Simulación registrada en auditoría (n.° ${r.id_log})`), onError: (e) => toast.error(e.message) })}>
            Registrar simulación
          </Boton>
        </div>
      </div>
    </Tarjeta>
  );
}

// ------------------------------------------------------------------ Modelo de ventas

function Regresion() {
  const g = useApi<GlobalRegresion>("/api/explicabilidad/global?modelo=regresion");
  if (g.isLoading) return <EsqueletoPagina />;
  if (g.error || !g.data) return <ErrorState error={g.error} reintentar={g.refetch} />;
  const r = g.data;
  const coef = Object.entries(r.coeficientes).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 10).reverse();
  const opcion: EChartsOption = {
    grid: { left: 8, right: 56, top: 4, bottom: 4, containLabel: true },
    tooltip: { trigger: "item", formatter: (p: any) => `<b>${p.name}</b><br/>${numero(p.value, 1)} soles por desviación` },
    xAxis: { type: "value", axisLabel: { formatter: (v: number) => numero(v, 0) } },
    yAxis: { type: "category", data: coef.map(([k]) => negocio(k)), axisLine: { show: false }, axisLabel: { color: COLORS.ink700, fontSize: 12 } },
    series: [{ type: "bar", barWidth: 14, data: coef.map(([, v]) => ({ value: v, itemStyle: { color: v >= 0 ? COLORS.primary : COLORS.peligro, borderRadius: 3 } })), label: { show: true, position: "right", formatter: (p: any) => numero(p.value, 0), fontSize: 11, color: COLORS.ink700 } }],
  };
  return (
    <>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard titulo="La venta media histórica domina la predicción" subtitulo={`Importancia por permutación en ${r.nombre}: caída de R² al desordenar cada variable`} fuente={r.metodo} nombreArchivo="importancia_regresion"
          datos={{ columnas: ["Variable", "Caída de R²"], filas: Object.entries(r.importancia).map(([k, v]) => [negocio(k), numero(v, 4)]) }}>
          <BarrasImportancia valores={r.importancia} n={10} alto={330} etiqueta="Importancia de las variables del modelo de ventas por producto." />
        </ChartCard>
        <ChartCard titulo="El descuento es la palanca comercial con más efecto" subtitulo="Coeficientes estandarizados de Ridge: soles de venta mensual por una desviación de la variable" fuente="Azul: aumenta las ventas · rojo: las reduce" nombreArchivo="coeficientes_ridge"
          datos={{ columnas: ["Variable", "Coeficiente"], filas: Object.entries(r.coeficientes).map(([k, v]) => [negocio(k), numero(v, 1)]) }}>
          <Grafico opcion={opcion} alto={330} etiqueta="Coeficientes del modelo Ridge de ventas por producto." />
        </ChartCard>
      </div>
      <ChartCard className="mt-6" titulo="Por grupos, el historial de ventas explica casi todo" subtitulo="Caída de R² al desordenar juntas las variables de cada grupo" nombreArchivo="bloques_regresion">
        <BarrasImportancia valores={r.bloques} n={7} etiqueta="Importancia por grupos de variables en el modelo de ventas." />
      </ChartCard>
    </>
  );
}
