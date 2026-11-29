import { echarts } from "./echarts";

/** Colores de los gráficos: los mismos de src/data/estilo_graficos.py y de los tokens CSS. */
export const COLORS = {
  primary: "#2a78d6",
  primary300: "#86b6ef",
  primary900: "#184f95",
  accent: "#eb6834",
  agua: "#1baf7a",
  violeta: "#8e5bd0",
  ink900: "#0b0b0b",
  ink700: "#52514e",
  ink500: "#6b6a65",
  line300: "#c3c2b7",
  line200: "#e1e0d9",
  surface: "#fcfcfb",
  neutro: "#f0efec",
  exito: "#1baf7a",
  advertencia: "#e8a33d",
  peligro: "#e34948",
  exitoSuave: "#e7f6ef",
  advertenciaSuave: "#fdf3e1",
  peligroSuave: "#fdecea",
  shapPos: "#e34948",
  shapNeg: "#2a78d6",
};

export const SEGMENTO_COLOR: Record<string, string> = {
  "Alto valor activos": COLORS.primary,
  "Valiosos inactivos": COLORS.accent,
  "Ocasionales inactivos": COLORS.agua,
};

export const COMUNIDAD_COLOR: Record<number, string> = { 0: COLORS.primary, 1: COLORS.violeta, 2: COLORS.agua };

export const NIVEL_COLOR: Record<string, string> = { Alto: COLORS.peligro, Medio: COLORS.advertencia, Bajo: COLORS.exito };

const FUENTE = "Inter Variable, system-ui, Segoe UI, sans-serif";

echarts.registerTheme("sportsmart", {
  color: [COLORS.primary, COLORS.accent, COLORS.agua, COLORS.violeta, COLORS.primary300, COLORS.primary900],
  backgroundColor: "transparent",
  textStyle: { fontFamily: FUENTE, color: COLORS.ink500, fontSize: 12 },
  title: { left: 0, textStyle: { color: COLORS.ink900, fontSize: 16, fontWeight: 600 }, subtextStyle: { color: COLORS.ink500, fontSize: 13 } },
  legend: { top: 0, left: 0, icon: "roundRect", itemWidth: 10, itemHeight: 10, textStyle: { color: COLORS.ink700, fontSize: 12 } },
  grid: { left: 8, right: 16, top: 36, bottom: 8, containLabel: true },
  categoryAxis: { axisLine: { lineStyle: { color: COLORS.line300 } }, axisTick: { show: false }, axisLabel: { color: COLORS.ink500, fontSize: 12 }, splitLine: { show: false } },
  valueAxis: { axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: COLORS.ink500, fontSize: 12 }, splitLine: { lineStyle: { color: COLORS.line200 } } },
  timeAxis: { axisLine: { lineStyle: { color: COLORS.line300 } }, axisTick: { show: false }, axisLabel: { color: COLORS.ink500, fontSize: 12 }, splitLine: { show: false } },
  line: { symbol: "circle", symbolSize: 5, lineStyle: { width: 2 }, smooth: false },
  bar: { itemStyle: { borderRadius: [0, 3, 3, 0] }, barMaxWidth: 28 },
  tooltip: {
    backgroundColor: "#ffffff",
    borderColor: COLORS.line200,
    borderWidth: 1,
    padding: [8, 12],
    textStyle: { color: COLORS.ink900, fontSize: 13, fontFamily: FUENTE },
    extraCssText: "box-shadow:0 4px 16px rgba(11,11,11,.08);border-radius:8px;",
  },
});

export const reducirMovimiento = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Fila de tooltip con punto de color. */
export function filaTooltip(color: string, nombre: string, valor: string) {
  return `<div style="display:flex;align-items:center;gap:8px;min-width:180px"><span style="width:8px;height:8px;border-radius:2px;background:${color}"></span><span style="color:${COLORS.ink700}">${nombre}</span><span style="margin-left:auto;font-weight:600;font-variant-numeric:tabular-nums">${valor}</span></div>`;
}
