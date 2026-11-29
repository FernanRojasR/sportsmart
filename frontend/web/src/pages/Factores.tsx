import { useMemo } from "react";
import type { EChartsOption } from "echarts";
import { X } from "lucide-react";
import { useApi } from "@/api/hooks";
import type { Regresion } from "@/api/tipos";
import { PageHeader } from "@/components/layout/PageHeader";
import { FilaKpi, KpiCard } from "@/components/KpiCard";
import { ChartCard } from "@/components/ChartCard";
import { EsqueletoPagina, ErrorState, MethodNote } from "@/components/Avisos";
import { StatusBadge } from "@/components/Insignias";
import { Boton, Selector, Tarjeta, TituloTarjeta } from "@/components/ui";
import { Grafico } from "@/charts/Grafico";
import { BarrasImportancia } from "@/charts/Importancia";
import { COLORS, filaTooltip } from "@/charts/theme";
import { entero, mes, mesCorto, metrica, numero, pct, soles, solesEje } from "@/lib/format";
import { useParametro } from "@/lib/useParametro";
import { cn } from "@/lib/cn";

const REFERENCIA = "Referencia (promedio móvil 3 meses)";

export default function Factores() {
  const { data, error, isLoading, refetch } = useApi<Regresion>("/api/regresion");
  const cabecera = <PageHeader titulo="Factores de ventas" pregunta="¿Qué explica las ventas de cada producto?" />;
  if (isLoading) return <>{cabecera}<EsqueletoPagina /></>;
  if (error || !data) return <>{cabecera}<ErrorState error={error} reintentar={refetch} /></>;
  return <Contenido r={data} />;
}

function Contenido({ r }: { r: Regresion }) {
  const v = r.ventas;
  const [categoria, setCategoria] = useParametro("categoria");
  const [producto, setProducto] = useParametro("producto");
  const categorias = useMemo(() => [...new Set(r.predicciones.map((p) => p.categoria))].sort(), [r]);
  const productos = useMemo(() => {
    const m = new Map<string, string>();
    r.predicciones.filter((p) => !categoria || p.categoria === categoria).forEach((p) => m.set(p.producto_id, p.subcategoria));
    return [...m].sort((a, b) => a[0].localeCompare(b[0]));
  }, [r, categoria]);
  const serie = useMemo(() => {
    const d = r.predicciones.filter((p) => (!categoria || p.categoria === categoria) && (!producto || p.producto_id === producto));
    return v.meses_prueba.map((m) => {
      const x = d.filter((p) => p.mes === m);
      return { mes: m, real: x.reduce((a, p) => a + p.ventas, 0), pred: x.reduce((a, p) => a + p.prediccion, 0) };
    });
  }, [r, categoria, producto]);
  const wape = (100 * serie.reduce((a, s) => a + Math.abs(s.real - s.pred), 0)) / Math.max(1, serie.reduce((a, s) => a + s.real, 0));
  const mejor = v.modelos[v.mejor_modelo];
  const cat = categoria ? v.por_categoria[categoria] : null;
  const alcance = producto ? `${producto} · ${productos.find((p) => p[0] === producto)?.[1] ?? ""}` : categoria || "todos los productos";

  const opcion = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 16, top: 40, bottom: 8, containLabel: true },
    legend: { data: ["Ventas reales", "Predicción"] },
    tooltip: { trigger: "axis", formatter: (p: any) => `<div style="font-weight:600;margin-bottom:4px">${mes(p[0].axisValue)}</div>${p.map((x: any) => filaTooltip(x.color, x.seriesName, soles(x.value))).join("")}` },
    xAxis: { type: "category", data: serie.map((s) => s.mes), axisLabel: { formatter: (m: string) => mesCorto(m) } },
    yAxis: { type: "value", axisLabel: { formatter: (x: number) => solesEje(x) } },
    series: [
      { name: "Ventas reales", type: "line", data: serie.map((s) => s.real), lineStyle: { width: 2.5, color: COLORS.primary }, itemStyle: { color: COLORS.primary }, symbolSize: 7 },
      { name: "Predicción", type: "line", data: serie.map((s) => s.pred), lineStyle: { width: 2, color: COLORS.accent, type: "dashed" }, itemStyle: { color: COLORS.accent }, symbolSize: 7 },
    ],
  }), [serie]);

  const modelos = Object.entries(v.modelos).sort((a, b) => b[1].r2 - a[1].r2);
  return (
    <>
      <PageHeader
        titulo="Factores de ventas"
        pregunta="¿Qué explica las ventas de cada producto?"
        acciones={
          <>
            <Selector etiqueta="Categoría" value={categoria} alCambiar={(x) => { setCategoria(x || null); setProducto(null); }} opciones={[{ valor: "", texto: "Todas las categorías" }, ...categorias.map((c) => ({ valor: c, texto: c }))]} />
            <Selector etiqueta="Producto" value={producto} alCambiar={(x) => setProducto(x || null)} opciones={[{ valor: "", texto: `Todos los productos (${productos.length})` }, ...productos.map(([id, sub]) => ({ valor: id, texto: `${id} · ${sub}` }))]} />
            {categoria || producto ? <Boton variante="fantasma" tam="compacto" onClick={() => { setCategoria(null); setProducto(null); }}><X className="size-3.5" aria-hidden /> Limpiar</Boton> : null}
          </>
        }
      />
      <FilaKpi>
        <KpiCard etiqueta="Mejor modelo" valor={v.mejor_modelo} contexto={`Elegido por R² de validación (${metrica(mejor.r2_validacion)})`} />
        <KpiCard etiqueta="R² en prueba" valor={metrica(mejor.r2)} contexto={`Meta > ${numero(v.meta_r2, 1)} · referencia ${metrica(v.modelos[REFERENCIA].r2)}`} ayuda="Proporción de la variación de las ventas por producto y mes que explica el modelo (1 es perfecto)." />
        <KpiCard etiqueta="Error total mensual" valor={pct(v.total_mensual.wape_pct)} contexto="WAPE de la suma de todos los productos" ayuda="Error absoluto ponderado: cuánto se equivoca el modelo al sumar las ventas de todos los productos cada mes." />
        <KpiCard etiqueta={producto ? "Error del producto" : categoria ? `R² de ${categoria}` : "Error por producto y mes"} valor={producto ? pct(wape) : cat ? metrica(cat.r2) : pct(mejor.wape_pct)} contexto={producto ? "WAPE en los 6 meses de prueba" : cat ? `WAPE ${pct(cat.wape_pct)} en la categoría` : "WAPE de cada producto por separado"} />
      </FilaKpi>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-8"
          titulo={`La predicción sigue a las ventas reales con un error de ${pct(wape)}`}
          subtitulo={`Ventas mensuales reales y predichas de ${alcance}, abril a septiembre de 2026 (prueba)`}
          fuente={`Modelo ${v.mejor_modelo} · ${entero(v.filas_prueba)} filas producto-mes en prueba`}
          nombreArchivo="real_vs_prediccion"
          datos={{ columnas: ["Mes", "Real", "Predicción"], filas: serie.map((s) => [mesCorto(s.mes), soles(s.real), soles(s.pred)]) }}
        >
          <Grafico opcion={opcion} alto={300} etiqueta={`Ventas reales y predichas por mes para ${alcance}; error de ${pct(wape)}.`} />
        </ChartCard>
        <ChartCard
          className="lg:col-span-4"
          titulo="El historial de ventas explica casi todo"
          subtitulo="Caída del R² al desordenar cada grupo de variables"
          fuente="Importancia por permutación sobre la prueba"
          nombreArchivo="factores_ventas"
          datos={{ columnas: ["Grupo de variables", "Caída de R²"], filas: Object.entries(v.importancia_bloques).map(([k, x]) => [k, numero(x, 3)]) }}
        >
          <BarrasImportancia valores={v.importancia_bloques} n={7} alto={290} etiqueta="Importancia de los grupos de variables; el historial de ventas es el factor dominante." />
        </ChartCard>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Tarjeta className="p-6 lg:col-span-8">
          <TituloTarjeta titulo="Comparación de modelos" subtitulo="Ventas por producto y mes; prueba de abril a septiembre de 2026" />
          <div className="overflow-x-auto rounded-md border border-line-200">
            <table className="w-full text-body-sm" aria-label="Comparación de modelos de regresión">
              <thead className="bg-surface-100 text-overline rotulo text-ink-500">
                <tr><th className="h-10 px-3 text-left">Modelo</th><th className="px-3 text-right">R² validación</th><th className="px-3 text-right">R² prueba</th><th className="px-3 text-right">RMSE</th><th className="px-3 text-right">WAPE</th></tr>
              </thead>
              <tbody>
                {modelos.map(([n, m]) => (
                  <tr key={n} className={cn("h-11 border-t border-line-200", n === v.mejor_modelo && "bg-primary-50", n === REFERENCIA && "text-ink-500")}>
                    <td className="px-3 font-semibold text-ink-900">{n === REFERENCIA ? "Referencia: promedio móvil de 3 meses" : n}{n === v.mejor_modelo ? <StatusBadge tono="info" className="ml-2">Elegido</StatusBadge> : null}</td>
                    <td className="px-3 text-right tabular">{m.r2_validacion !== undefined ? metrica(m.r2_validacion) : "—"}</td>
                    <td className="px-3 text-right font-semibold tabular">{metrica(m.r2)}</td>
                    <td className="px-3 text-right tabular">{soles(m.rmse)}</td>
                    <td className="px-3 text-right tabular">{pct(m.wape_pct)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-caption text-ink-500">Ridge, Lasso y la regresión múltiple logran un R² de prueba algo mayor, con diferencias pequeñas; {v.mejor_modelo} se eligió por su resultado de validación, antes de ver la prueba.</p>
        </Tarjeta>
        <ChartCard className="lg:col-span-4" titulo="Variables más influyentes" subtitulo="Caída de R² al desordenar cada variable" nombreArchivo="variables_regresion"
          datos={{ columnas: ["Variable", "Caída de R²"], filas: Object.entries(v.importancia_variables).map(([k, x]) => [k, numero(x, 4)]) }}>
          <BarrasImportancia valores={v.importancia_variables} n={6} decimales={3} etiqueta="Variables con mayor importancia en el modelo de ventas por producto." />
        </ChartCard>
      </div>

      <MethodNote className="mt-6" resumen={`${v.mejor_modelo} por producto y mes · ${entero(v.filas_entrenamiento)} filas de entrenamiento`}>
        <p>Cada fila es un producto en un mes. Las variables usan solo información anterior al mes que se predice: ventas de meses previos, precio, costo, descuentos de campaña, stock y calendario.</p>
        <p>Los hiperparámetros se eligieron con validación temporal (siempre se valida con meses posteriores a los de entrenamiento) y la prueba final es abril a septiembre de 2026.</p>
        <p>La importancia por grupos desordena juntas las variables de un mismo bloque, para no repartir su efecto entre variables parecidas.</p>
      </MethodNote>
    </>
  );
}
