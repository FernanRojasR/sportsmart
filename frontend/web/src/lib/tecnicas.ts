import { numero } from "./format";

/** Formato del resultado de cada técnica en las tablas de evaluación. */
export function resultadoTecnica(tecnica: string, v: number): string {
  if (tecnica === "Asociación") return numero(v, 0);
  if (tecnica === "Series temporales") return `${numero(v, 2)}\u00a0%`;
  return numero(v, 3);
}

export const anclaTecnica = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-");

/** Pantalla donde se ve cada técnica en funcionamiento. */
export const PANTALLA_TECNICA: Record<string, string> = {
  "Asociación": "/productos/asociacion",
  "Clustering": "/clientes/segmentos",
  "Series temporales": "/ventas/pronostico",
  "Grafos": "/productos/relaciones",
  "Regresión": "/ventas/factores",
  "Clasificación": "/clientes/riesgo",
  "Minería de textos": "/opiniones",
};
