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

export interface Resumen {
  kpis: { ventas: number; pedidos: number; compradores: number; registrados: number; pct_sin_compra: number; periodo: [string, string]; pronostico_90: number; variacion_90_pct: number };
  ventas_mensuales: { mes: string; ventas: number }[];
  pronostico_mensual: { mes: string; pronostico: number }[];
  segmentos: { segmento: Segmento; clientes: number; pct_clientes: number; pct_ventas: number }[];
  sentimiento: { Positivo: number; Neutro: number; Negativo: number; Mixto: number; aspecto_mas_negativo: string; con_comentario: number };
  modelos: ResultadoTecnica[];
  alertas: Alerta[];
}
