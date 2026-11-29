import { useSyncExternalStore } from "react";

/** Base de la API. Vacía cuando la web y la API se sirven desde el mismo dominio. */
const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export class ApiError extends Error {
  constructor(public status: number, message: string, public detalle?: string) {
    super(message);
  }
}

// ---- Estado de conexión: si la API no responde se muestran los últimos resultados guardados (respaldo estático)
type Conexion = "ok" | "respaldo" | "caida";
let estado: Conexion = "ok";
const oyentes = new Set<() => void>();
function fijar(e: Conexion) {
  if (e !== estado) {
    estado = e;
    oyentes.forEach((f) => f());
  }
}
export function useConexion(): Conexion {
  return useSyncExternalStore((f) => (oyentes.add(f), () => oyentes.delete(f)), () => estado);
}

/** /api/segmentos → /respaldo/segmentos.json. Solo existen para las rutas GET sin parámetros. */
function rutaRespaldo(ruta: string) {
  const limpia = ruta.replace(/^\/api\//, "").split("?")[0];
  return `/respaldo/${limpia.replace(/\//g, "_")}.json`;
}

async function aError(r: Response): Promise<ApiError> {
  let detalle: string | undefined;
  try {
    const j = await r.json();
    detalle = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail);
  } catch {
    /* sin cuerpo JSON */
  }
  const mensaje = r.status === 404 ? detalle ?? "No encontramos lo que buscas." : r.status === 422 ? detalle ?? "Los datos enviados no son válidos." : "El servidor de modelos tuvo un problema.";
  return new ApiError(r.status, mensaje, detalle);
}

export async function apiGet<T>(ruta: string): Promise<T> {
  let r: Response;
  try {
    r = await fetch(BASE + ruta, { headers: { Accept: "application/json" } });
  } catch {
    return respaldo<T>(ruta);
  }
  if (r.status >= 500 && r.status !== 501) return respaldo<T>(ruta, await aError(r));
  if (!r.ok) throw await aError(r);
  fijar("ok");
  return r.json() as Promise<T>;
}

async function respaldo<T>(ruta: string, original?: ApiError): Promise<T> {
  try {
    const r = await fetch(rutaRespaldo(ruta));
    if (r.ok && (r.headers.get("content-type") ?? "").includes("json")) {
      fijar("respaldo");
      return r.json() as Promise<T>;
    }
  } catch {
    /* tampoco hay respaldo */
  }
  fijar("caida");
  throw original ?? new ApiError(0, "No pudimos conectar con el servidor de modelos.");
}

export async function apiPost<T>(ruta: string, cuerpo: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(BASE + ruta, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(cuerpo) });
  } catch {
    fijar("caida");
    throw new ApiError(0, "No pudimos conectar con el servidor de modelos. Las predicciones en vivo requieren la API.");
  }
  if (!r.ok) throw await aError(r);
  fijar("ok");
  return r.json() as Promise<T>;
}
