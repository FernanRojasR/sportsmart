/** Formato numérico de los informes (equivalente a numero() de Python): 13 968 142 y 70,9. */
const NBSP = " "; // espacio no separable: la cifra no se parte en dos líneas

export function numero(v: number | null | undefined, dec = 1): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  const s = (v + 0).toFixed(dec);
  const negativo = s.startsWith("-") && Number(s) !== 0;
  const [ent, frac] = s.replace("-", "").split(".");
  const conEspacios = ent.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${negativo ? "−" : ""}${conEspacios}${frac ? `,${frac}` : ""}`;
}

export const entero = (v: number | null | undefined) => numero(v, 0);
export const soles = (v: number | null | undefined, dec = 0) => (v === null || v === undefined ? "—" : `S/${NBSP}${numero(v, dec)}`);
export const pct = (v: number | null | undefined, dec = 1) => (v === null || v === undefined ? "—" : `${numero(v, dec)}${NBSP}%`);
export const pp = (v: number, dec = 0) => `${v > 0 ? "+" : ""}${numero(v, dec)}${NBSP}pp`;
export const metrica = (v: number | null | undefined) => numero(v, 3);

/** Soles abreviados para ejes: S/ 1 358 mil · S/ 1,36 M. */
export function solesCorto(v: number): string {
  const a = Math.abs(v);
  if (a >= 1_000_000) return `S/${NBSP}${numero(v / 1_000_000, 2)}${NBSP}M`;
  if (a >= 100_000) return `S/${NBSP}${numero(v / 1000, 0)}${NBSP}mil`;
  return soles(v);
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** 2026-09-30 → 30/09/2026 (sin conversión de zona horaria). */
export function fecha(iso: string | null | undefined): string {
  if (!iso) return "—";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

export function fechaHora(iso: string): string {
  return `${fecha(iso)} ${iso.slice(11, 19)}`;
}

/** 2026-09 → sep 2026. */
export function mes(ym: string): string {
  const [a, m] = ym.split("-");
  return `${MESES[Number(m) - 1]} ${a}`;
}

export const mesCorto = (ym: string) => {
  const [a, m] = ym.split("-");
  return `${MESES[Number(m) - 1]} ${a.slice(2)}`;
};

export const plural = (n: number, uno: string, varios: string) => `${entero(n)}${NBSP}${n === 1 ? uno : varios}`;

/** Soles para ejes de gráficos: una sola unidad por eje (S/ 90 mil, S/ 120 mil, S/ 1,2 M). */
export function solesEje(v: number): string {
  const a = Math.abs(v);
  if (a >= 1_000_000) return `S/${NBSP}${numero(v / 1_000_000, 1)}${NBSP}M`;
  if (a >= 10_000) return `S/${NBSP}${numero(v / 1000, 0)}${NBSP}mil`;
  return soles(v);
}
