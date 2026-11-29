import { useContext, useMemo } from "react";
import ReactEChartsCore from "echarts-for-react/lib/core";
import type { EChartsOption } from "echarts";
import type { ECharts } from "echarts";
import "./theme";
import { echarts } from "./echarts";
import { reducirMovimiento } from "./theme";
import { ChartCardContexto } from "@/components/ChartCard";

interface Props {
  opcion: EChartsOption;
  alto?: number;
  /** Resumen de la conclusión para lectores de pantalla. */
  etiqueta: string;
  eventos?: Record<string, (p: unknown) => void>;
  className?: string;
}

/** Envoltorio de ECharts con el tema del proyecto, animación de 400 ms y registro en su ChartCard (PNG). */
export function Grafico({ opcion, alto = 300, etiqueta, eventos, className }: Props) {
  const ctx = useContext(ChartCardContexto);
  const sinMovimiento = reducirMovimiento();
  const opt = useMemo<EChartsOption>(() => ({ animation: !sinMovimiento, animationDuration: 400, animationEasing: "cubicOut", ...opcion }), [opcion, sinMovimiento]);
  return (
    <div role="img" aria-label={etiqueta} className={className}>
      <ReactEChartsCore
        echarts={echarts}
        option={opt}
        theme="sportsmart"
        notMerge
        lazyUpdate
        style={{ height: alto, width: "100%" }}
        opts={{ renderer: "canvas" }}
        onEvents={eventos}
        onChartReady={(i: ECharts) => ctx?.registrar(i)}
      />
    </div>
  );
}
