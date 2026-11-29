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

export interface MetricasModelo { auc_validacion: number; auc: number; pr_auc: number; recall: number; precision: number; f1: number; exactitud: number; parametros: Record<string, number | string | null> }

export interface ResumenClasificacion {
  datos: { entrenamiento: number; prueba: number; tasa_abandono_pct: number; variables: string[]; corte: string; ventana_dias: number };
  modelos: Record<string, MetricasModelo>;
  referencia: { nombre: string; auc: number; recall: number };
  mejor_validacion: string;
  desplegado: string;
  tolerancia_despliegue: number;
  diferencia_validacion: number;
  meta_auc: number;
  cumple_meta: boolean;
  prueba: {
    matriz_confusion: { vp: number; fn: number; fp: number; vn: number };
    roc: { fpr: number[]; tpr: number[] };
    pr: { recall: number[]; precision: number[] };
    umbrales: { umbral: number; recall: number; precision: number; f1: number; marcados_pct: number }[];
    histograma: number[];
  };
  puntuacion: { fecha: string; clientes: number; alto: number; medio: number; bajo: number; umbral_medio: number; umbral_alto: number; histograma: number[]; motivos: Record<string, number> };
  importancia_global: Record<string, number>;
  clv_en_riesgo: number;
  version: string;
}

export interface ClienteRiesgo {
  cliente_id: string; probabilidad: number; nivel: Nivel; segmento: Segmento; departamento: string | null; motivo_principal: string | null; motivo_pp: number | null; clv: number; recencia: number;
}

export interface Oferta { antecedente: string; consecuente: string; confianza: number; lift: number; soporte: number }

export interface FichaCliente {
  perfil: { cliente_id: string; edad: number | null; genero: string | null; departamento: string | null; fecha_registro: string; canal_adquisicion: string | null; deporte_preferido: string | null;
    segmento: Segmento | null; con_compras: boolean; atipico_dbscan: boolean | null; anios_cliente: number };
  kpis: { pedidos: number | null; gasto: number | null; recencia: number | null; clv: number | null; ticket_medio: number | null };
  activo: boolean;
  riesgo: { probabilidad: number; nivel: Nivel; motivo: string | null } | null;
  historial: { mes: string; pedidos: number; ventas: number }[];
  subcategorias: { subcategoria: string; unidades: number; ultima: string }[];
  ofertas: Oferta[];
  opiniones: { fecha: string; puntuacion: number | null; comentario: string; sentimiento: string; puntaje: number; aspectos: string | null }[];
  recomendacion: string;
  siguiente: string;
}

export interface Prediccion {
  base: number; probabilidad: number; nivel: Nivel; modelo: string; version: string; cliente_id: string; simulado: boolean; id_log?: number; ms: number;
  contribuciones: { variable: string; valor: number | null; pp: number; logit: number }[];
  otras: { n: number; pp: number };
  variables: Record<string, number | null>;
}

export interface ExplicacionLime {
  pesos: { variable: string; pp_por_desviacion: number; valor: number }[];
  probabilidad_local: number; r2_local: number; muestras: number; probabilidad: number; nivel: Nivel; cliente_id: string; modelo: string; version: string; id_log?: number; ms: number;
}

export interface GlobalAbandono {
  modelo: "clasificacion"; nombre: string; base_probabilidad: number; metodo: string;
  importancia_global: Record<string, number>; importancia_nativa: Record<string, number>;
  beeswarm: Record<string, { shap: number[]; valor: (number | null)[] }>;
  rangos: Record<string, { min: number; "50%": number; max: number }>;
}

export interface GlobalRegresion { modelo: "regresion"; nombre: string; metodo: string; importancia: Record<string, number>; bloques: Record<string, number>; coeficientes: Record<string, number> }

export interface MetricasSerie { mape_diario: number; mape_semanal: number; rmse_diario: number; mae_diario: number; r2_diario: number; error_total_pct: number }

export interface Series {
  serie: { dias: number; inicio: string; fin: string; ventas_total: number; dias_prueba: number; inicio_prueba: string };
  descomposicion: { fuerza_estacional_semanal: number; fuerza_tendencia: number; indice_dia_semana: Record<string, number>; efecto_quincena: number };
  prueba_6_meses: Record<string, MetricasSerie>;
  mejor_modelo: string;
  meta_mape_semanal: number;
  cumple_meta: boolean;
  pronostico_futuro: Record<string, { pronostico: number; limite_inferior_80: number; limite_superior_80: number; mismo_periodo_anio_anterior: number }>;
  supuesto_campanias: string;
  temporada_alta_2025: { inicio: string; dias: number; metricas: Record<string, MetricasSerie> };
  curva_prueba: { fechas: string[]; real: number[] } & Record<string, number[] | string[]>;
  ventas_mensuales: Record<string, number>;
  pronostico: { fecha: string; pronostico: number; limite_inferior: number; limite_superior: number; descuento_campania_supuesto: number }[];
  indice_mes: Record<string, number>;
}

export interface MetricasRegresion { r2: number; rmse: number; mae: number; wape_pct: number; r2_validacion?: number; parametros: Record<string, number> }

export interface Regresion {
  ventas: {
    filas_entrenamiento: number; filas_prueba: number; meses_prueba: string[];
    modelos: Record<string, MetricasRegresion>; mejor_modelo: string; meta_r2: number; cumple_meta: boolean;
    total_mensual: { mes: string[]; real: number[]; prediccion: number[]; wape_pct: number };
    por_categoria: Record<string, { r2: number; rmse: number; mae: number; wape_pct: number }>;
    importancia_variables: Record<string, number>; importancia_bloques: Record<string, number>;
  };
  predicciones: { producto_id: string; mes: string; categoria: string; subcategoria: string; ventas: number; prediccion: number }[];
}

export interface Regla { antecedente: string; consecuente: string; n_antecedente: number; soporte: number; confianza: number; lift: number; leverage: number; conviction: number; redundante: boolean }

export interface Asociacion {
  canastas: { pedidos: number; subcategorias: number; items_por_pedido: number; pct_multi_subcategoria: number };
  nivel_producto: { productos: number; soporte_max_producto_pct: number; soporte_max_par_pct: number; pedidos_max_par: number };
  comparacion: { soporte_min: number; algoritmo: string; conjuntos: number; segundos: number; memoria_mb: number; resultados_identicos: boolean }[];
  reglas: { soporte_min: number; lift_min: number; confianza_min: number; total: number; no_redundantes: number; lift_max: number; lift_mediana: number };
  validacion_temporal: { pedidos_entrenamiento: number; pedidos_prueba: number; reglas_entrenamiento: number; se_mantienen_lift: number; se_mantienen_soporte: number; correlacion_lift: number };
  reglas_tabla: Regla[];
}

export interface NodoGrafo { producto_id: string; grado: number; fuerza: number; pagerank: number; intermediacion: number; comunidad: number; categoria: string; subcategoria: string; nombre: string; precio_lista: number }

export interface Grafos {
  heterogeneo: { clientes: number; productos: number; aristas_compra: number; aristas_recomienda: number; pct_recomienda: number };
  producto_producto: { umbral_pedidos: number; nodos: number; aristas: number; densidad: number; coef_agrupamiento: number };
  comunidades: { n: number; modularidad: number; meta: number; estabilidad: { ari_medio: number }; referencia_azar: { modularidad_media: number; modularidad_max: number };
    perfil: { comunidad: number; productos: number; subcategorias_principales: string[]; ingresos_pct: number; etiqueta: string }[] };
  patrones_frecuentes: { patron: string; pedidos: number; soporte_pct: number; veces_sobre_azar: number }[];
  clientes_relacionados: { vecino_comparte_deporte_pct: number; azar_comparte_deporte_pct: number };
  nodos: NodoGrafo[];
  aristas: { origen: string; destino: string; pedidos: number }[];
}

export interface Tema { aspecto: string; menciones: number; negativas: number; positivas: number; neutras: number; pct_negativas: number; ejemplos_negativos: string[]; ejemplos_positivos: string[] }

export interface ResumenTextos {
  datos: { opiniones: number; con_comentario: number; textos_distintos: number; puntuacion_media: number };
  sentimiento: { modelo: string; f1_macro: number; f1_negativo: number; f1_positivo: number; exactitud: number; referencia_f1_macro: number; referencia_nombre: string; entrenamiento: number; prueba: number;
    textos_distintos_entrenamiento: number; textos_distintos_prueba: number; textos_compartidos: number; meta_f1: number; cumple_meta: boolean; advertencia: string };
  distribucion: Record<"Positivo" | "Neutro" | "Negativo" | "Mixto", number>;
  estrellas: Record<string, number>;
  temas: Tema[];
  temas_nmf: { tema: number; terminos: string[]; aspecto: string; opiniones: number }[];
  terminos_por_puntuacion: Record<string, { termino: string; peso: number }[]>;
  coocurrencias: { a: string; b: string; veces: number; pmi: number }[];
  tendencia: { meses: string[]; negativas_pct: number[]; por_aspecto: Record<string, (number | null)[]> };
  reclamos_atencion: Record<string, number>;
  aspecto_mas_negativo: string;
  ejemplos: Record<"Positivo" | "Negativo" | "Mixto", string>;
  version: string;
}

export interface AnalisisTexto {
  sentimiento: "Positivo" | "Negativo" | "Neutro" | "Mixto";
  puntaje: number;
  clausulas: { texto: string; probabilidad_positivo: number; sentimiento: string; aspectos: string[] }[];
  aspectos: Record<string, { sentimiento: string; puntaje: number }>;
  resaltado: { inicio: number; fin: number; tipo: "positivo" | "negativo" | "aspecto"; aspecto: string | null }[];
  terminos_clave: { termino: string; peso: number }[];
  version: string;
  id_log?: number;
  ms: number;
}

export interface Evaluacion {
  resultados: ResultadoTecnica[];
  bootstrap: {
    series: { semanas: number; mape_modelo_ic95: [number, number]; mape_referencia_ic95: [number, number]; mejora_puntos_ic95: [number, number] };
    regresion: { productos: number; r2_modelo_ic95: [number, number]; r2_referencia_ic95: [number, number]; mejora_r2_ic95: [number, number] };
  };
  no_alcanzadas: { analisis: string; resultado: string; referencia_meta: string; causa: string; decision: string }[];
  respuestas: { n: string; pregunta: string; respuesta: string }[];
}

export interface Monitoreo {
  modelo: string; version: string;
  ventana: { referencia: string; actual: string; filas_referencia: number; filas_actual: number };
  umbrales: { psi_vigilar: number; psi_reentrenar: number; auc_reentrenar: number };
  estado_general: "Estable" | "Vigilar" | "Reentrenar"; motivo: string; variables_con_drift: number; variables_total: number;
  variables: { variable: string; psi: number; media_entrenamiento: number; media_actual: number; estado: string }[];
  prediccion: { psi: number; estado: string; media_referencia_pct: number; media_actual_pct: number };
  desempeno: { corte: string; clientes: number; auc: number; tasa_abandono_pct: number; probabilidad_media_pct: number; en_entrenamiento: boolean }[];
  auc_ultimo_corte: number; corte_ultimo: string; ultimo_entrenamiento: string;
  registro: { tecnica: string; modelo: string; version: string; fecha: string; datos: string | null; huella: string | null; metrica: string; resultado: number; estado: string }[];
  importancia: string[];
}

export interface FilaAuditoria { id: number; fecha: string; modelo: string; version: string; tipo: string; entrada_resumen: string; resultado_resumen: string; ms: number }
export interface ListaAuditoria { filas: FilaAuditoria[]; total: number; ms_medio: number | null; hoy: number; modelos: string[] }
export interface DetalleAuditoria extends FilaAuditoria { entrada: unknown; salida: unknown }
