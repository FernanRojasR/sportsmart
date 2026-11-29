import { useMemo } from "react";
import type { EChartsOption } from "echarts";
import { Grafico } from "./Grafico";
import { COLORS } from "./theme";
import { negocio, valorVariable } from "@/lib/variables";
import { numero, pp } from "@/lib/format";

export interface Contribucion { variable: string; valor: number | null; pp: number }
export interface ExplicacionShap { base: number; probabilidad: number; contribuciones: Contribucion[]; otras: { n: number; pp: number } }

/** Waterfall SHAP en puntos porcentuales: rojo empuja hacia el abandono, azul lo retiene (§6.4). */
export function ShapWaterfall({ e, clienteId, alto }: { e: ExplicacionShap; clienteId: string; alto?: number }) {
  const opcion = useMemo<EChartsOption>(() => {
    const pasos = [...e.contribuciones.map((c) => ({ nombre: `${negocio(c.variable)} = ${valorVariable(c.variable, c.valor)}`, tecnico: c.variable, delta: c.pp })), ...(e.otras.n > 0 ? [{ nombre: `Otras ${e.otras.n} variables`, tecnico: "", delta: e.otras.pp }] : [])];
    const filas: { nombre: string; tecnico: string; inicio: number; fin: number; tipo: "base" | "paso" | "final" }[] = [{ nombre: "Probabilidad base del modelo", tecnico: "", inicio: 0, fin: e.base, tipo: "base" }];
    let acc = e.base;
    for (const p of pasos) {
      filas.push({ nombre: p.nombre, tecnico: p.tecnico, inicio: acc, fin: acc + p.delta, tipo: "paso" });
      acc += p.delta;
    }
    filas.push({ nombre: `Probabilidad para ${clienteId}`, tecnico: "", inicio: 0, fin: e.probabilidad, tipo: "final" });
    const max = Math.min(100, Math.ceil((Math.max(...filas.map((f) => Math.max(f.inicio, f.fin))) + 8) / 10) * 10);
    return {
      grid: { left: 16, right: 64, top: 4, bottom: 4, containLabel: true },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (p: any) => {
          const f = filas[p[0].dataIndex];
          if (f.tipo !== "paso") return `<b>${f.nombre}</b><br/>${numero(f.fin, 1)} %`;
          return `<b>${f.nombre}</b>${f.tecnico ? `<br/><span style="color:${COLORS.ink500};font-size:12px">${f.tecnico}</span>` : ""}<br/>${pp(f.fin - f.inicio, 1)} · ${f.fin > f.inicio ? "empuja hacia el abandono" : "lo retiene"}`;
        },
      },
      xAxis: { type: "value", min: 0, max, axisLabel: { formatter: (v: number) => `${v} %` } },
      yAxis: { type: "category", inverse: true, data: filas.map((f) => f.nombre), axisLine: { show: false }, axisLabel: { color: COLORS.ink700, fontSize: 12, width: 260, overflow: "truncate" } },
      series: [
        { type: "bar", stack: "w", silent: true, itemStyle: { color: "transparent" }, data: filas.map((f) => Math.min(f.inicio, f.fin)) },
        {
          type: "bar",
          stack: "w",
          barWidth: 18,
          data: filas.map((f) => ({
            value: Math.max(Math.abs(f.fin - f.inicio), 0.4),
            itemStyle: { color: f.tipo === "base" ? COLORS.line300 : f.tipo === "final" ? COLORS.primary900 : f.fin >= f.inicio ? COLORS.shapPos : COLORS.shapNeg, borderRadius: 3 },
          })),
          label: {
            show: true,
            position: "right",
            color: COLORS.ink700,
            fontSize: 12,
            fontWeight: 600,
            formatter: (p: any) => {
              const f = filas[p.dataIndex];
              return f.tipo === "paso" ? pp(f.fin - f.inicio, 1) : `${numero(f.fin, 1)} %`;
            },
          },
        },
      ],
    };
  }, [e, clienteId]);
  const n = e.contribuciones.length + (e.otras.n > 0 ? 1 : 0) + 2;
  const principal = e.contribuciones.find((c) => c.pp > 0);
  return (
    <>
      <Grafico opcion={opcion} alto={alto ?? n * 34 + 12} etiqueta={`Explicación de la probabilidad de ${numero(e.probabilidad, 0)} % para ${clienteId}. ${principal ? `Lo que más la sube: ${negocio(principal.variable)}.` : ""}`} />
      <p className="mt-2 flex flex-wrap gap-4 text-caption text-ink-500">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: COLORS.shapPos }} />Rojo: empuja hacia el abandono</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: COLORS.shapNeg }} />Azul: lo retiene</span>
      </p>
    </>
  );
}

/** Frase de lectura para el jurado: convierte el gráfico en una explicación verbal (§8.11). */
export function lecturaShap(e: ExplicacionShap): string {
  const sube = e.contribuciones.filter((c) => c.pp > 0).sort((a, b) => b.pp - a.pp);
  const baja = e.contribuciones.filter((c) => c.pp < 0).sort((a, b) => a.pp - b.pp);
  const p = `El modelo estima ${numero(e.probabilidad, 0)} %`;
  if (sube[0] && baja[0]) return `${p} principalmente por ${negocio(sube[0].variable).toLowerCase()} (${valorVariable(sube[0].variable, sube[0].valor)}); lo que más lo retiene es ${negocio(baja[0].variable).toLowerCase()} (${valorVariable(baja[0].variable, baja[0].valor)}).`;
  if (sube[0]) return `${p} principalmente por ${negocio(sube[0].variable).toLowerCase()} (${valorVariable(sube[0].variable, sube[0].valor)}).`;
  if (baja[0]) return `${p}: el riesgo queda bajo sobre todo por ${negocio(baja[0].variable).toLowerCase()} (${valorVariable(baja[0].variable, baja[0].valor)}).`;
  return `${p}.`;
}
