export const RIESGO = { medio: 0.3, alto: 0.6 } as const;
export const PSI = { vigilar: 0.1, reentrenar: 0.25 } as const;

export type Nivel = "Alto" | "Medio" | "Bajo";

export function nivelRiesgo(p: number, alto: number = RIESGO.alto, medio: number = RIESGO.medio): Nivel {
  return p >= alto ? "Alto" : p >= medio ? "Medio" : "Bajo";
}

export const SEGMENTOS = ["Alto valor activos", "Valiosos inactivos", "Ocasionales inactivos"] as const;
export type Segmento = (typeof SEGMENTOS)[number];

export const ACCION_SEGMENTO: Record<Segmento, string> = {
  "Alto valor activos": "Fidelizar",
  "Valiosos inactivos": "Reactivar",
  "Ocasionales inactivos": "Convertir",
};

export const COMUNIDADES: Record<number, string> = { 0: "Running y fútbol", 1: "Training y yoga", 2: "Outdoor" };
export const FECHA_CORTE = "2026-09-30";
export const PIE_ACADEMICO = "Empresa y datos ficticios, con fines académicos · UNMSM · FISI · Minería de Datos";
