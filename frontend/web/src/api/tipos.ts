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

export interface PerfilSegmento {
  segmento: Segmento; clientes: number; recencia: number; frecuencia: number; monetario: number; longitud: number; ticket_medio: number; clv: number;
  ventas: number; clv_total: number; pct_retraso: number; activos_180d: number; pct_clientes: number; pct_ventas: number; edad: number; n_subcategorias: number;
}

export interface MetricasCluster { silhouette: number; davies_bouldin: number; calinski_harabasz: number; grupos: number; ruido_pct: number }

export interface Segmentos {
  clientes: number;
  perfil_segmentos: PerfilSegmento[];
  comparacion: Record<string, MetricasCluster>;
  atipicos_dbscan: { clientes: number; monetario_mediana: number; monetario_mediana_resto: number; frecuencia_mediana: number; frecuencia_mediana_resto: number; pct_ventas: number };
  pca: { varianza_2d_pct: number; x: number[]; y: number[]; segmento: Segmento[] };
  meta_silhouette: number;
  estabilidad_k3: { ari_medio_semillas: number; ari_medio_submuestras: number; ari_min_submuestras: number };
}

export interface FilaClienteSegmento {
  cliente_id: string; segmento: Segmento; recencia: number; frecuencia: number; monetario: number; clv: number; atipico_dbscan: boolean; nivel: Nivel | null; probabilidad: number | null;
}

export interface Pagina<T> { total: number; pagina: number; tam: number; filas: T[] }
