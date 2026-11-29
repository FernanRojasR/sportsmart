import { useMemo } from "react";
import type { EChartsOption } from "echarts";
import { Grafico } from "./Grafico";
import { COLORS } from "./theme";
import { numero } from "@/lib/format";
import { RIESGO } from "@/lib/umbrales";

/** Semicírculo 0–100 % con zonas bajo, medio y alto, y el número al centro. */
export function RiskGauge({ probabilidad, alto = 200 }: { probabilidad: number; alto?: number }) {
  const opcion = useMemo<EChartsOption>(() => ({
    series: [{
      type: "gauge",
      startAngle: 180,
      endAngle: 0,
      min: 0,
      max: 100,
      radius: "100%",
      center: ["50%", "78%"],
      splitNumber: 10,
      axisLine: { lineStyle: { width: 16, color: [[RIESGO.medio, COLORS.exito], [RIESGO.alto, COLORS.advertencia], [1, COLORS.peligro]] } },
      pointer: { icon: "triangle", length: "16%", width: 12, offsetCenter: [0, "-66%"], itemStyle: { color: COLORS.ink900 } },
      anchor: { show: false },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { distance: -38, color: COLORS.ink500, fontSize: 11, formatter: (v: number) => ([0, 30, 60, 100].includes(Math.round(v)) ? `${Math.round(v)}` : "") },
      title: { show: false },
      detail: { valueAnimation: true, offsetCenter: [0, "-18%"], fontSize: 34, fontWeight: 700, color: COLORS.ink900, formatter: (v: number) => `${numero(v, 0)} %` },
      data: [{ value: probabilidad }],
    }],
  }), [probabilidad]);
  return <Grafico opcion={opcion} alto={alto} etiqueta={`Riesgo de abandono de ${numero(probabilidad, 0)} %.`} />;
}
