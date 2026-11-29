/** Tipos de las respuestas de la API (backend/api/main.py). */
import type { Nivel, Segmento } from "@/lib/umbrales";

export interface Meta {
  fecha_corte: string;
  version_modelos: string;
  version_api: string;
  datos_simulados: boolean;
  ejemplos: { riesgo_alto: string; riesgo_bajo: string; sin_compras: string | null };
  variables: Record<string, string>;
}

export interface ClienteBusqueda {
  cliente_id: string;
  segmento: Segmento | null;
  nivel: Nivel | null;
  departamento: string | null;
  deporte_preferido: string | null;
  con_compras: boolean;
}

export interface ResultadoTecnica {
  tecnica: string;
  modelo: string;
  metrica: string;
  resultado: number;
  meta: string;
  cumple: boolean;
  referencia: number;
  referencia_nombre: string;
  mejor_si: "mayor" | "menor";
  validacion: string;
  supera_referencia: boolean;
}

export interface Alerta {
  tipo: "peligro" | "advertencia" | "exito";
  valor: number | null;
  texto: string;
  detalle: string;
  enlace: string;
}
