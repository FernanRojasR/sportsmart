import { useMemo } from "react";
import type { EChartsOption } from "echarts";
import { Grafico } from "./Grafico";
import { COLORS } from "./theme";
import { negocio } from "@/lib/variables";
import { numero } from "@/lib/format";

/** Barras horizontales ordenadas de importancia; la primera se resalta en naranja (§6.1). */
export function BarrasImportancia({ valores, n = 8, alto, decimales = 3, etiqueta, resaltarPrimera = true, formato }: { valores: Record<string, number>; n?: number; alto?: number; decimales?: number; etiqueta: string; resaltarPrimera?: boolean; formato?: (v: number) => string }) {
  const filas = Object.entries(valores).sort((a, b) => b[1] - a[1]).slice(0, n).reverse();
  const f = formato ?? ((v: number) => numero(v, decimales));
  const opcion = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 56, top: 4, bottom: 4, containLabel: true },
    tooltip: { trigger: "item", formatter: (p: any) => `<b>${negocio(filas[p.dataIndex][0])}</b><br/><span style="color:${COLORS.ink500};font-size:12px">${filas[p.dataIndex][0]}</span><br/>${f(p.value)}` },
    xAxis: { type: "value", show: false },
    yAxis: { type: "category", data: filas.map(([k]) => negocio(k)), axisLine: { show: false }, axisLabel: { color: COLORS.ink700, fontSize: 12, width: 190, overflow: "truncate" } },
    series: [{ type: "bar", barWidth: 16, data: filas.map(([, v], i) => ({ value: v, itemStyle: { color: resaltarPrimera && i === filas.length - 1 ? COLORS.accent : COLORS.primary } })), label: { show: true, position: "right", formatter: (p: any) => f(p.value), color: COLORS.ink700, fontSize: 12 } }],
  }), [valores, n]);
  return <Grafico opcion={opcion} alto={alto ?? 28 * filas.length + 16} etiqueta={etiqueta} />;
}
