/** Diccionario de variables técnicas a lenguaje de negocio (guía §10.5). El nombre técnico va en el tooltip. */
export const VARIABLE_NEGOCIO: Record<string, string> = {
  recencia: "Días desde su última compra",
  frecuencia: "Pedidos totales",
  frecuencia_180d: "Pedidos en los últimos 180 días",
  monetario: "Gasto total",
  monetario_180d: "Gasto en los últimos 180 días",
  ticket_medio: "Ticket promedio",
  ticket_max: "Ticket máximo",
  pct_retraso: "Entregas con retraso",
  tasa_devolucion: "Tasa de devoluciones",
  devoluciones: "Devoluciones",
  reclamos: "Reclamos",
  puntuacion_media: "Puntuación media de sus opiniones",
  tasa_clic: "Clics en campañas",
  tasa_apertura: "Apertura de correos",
  campanias_recibidas: "Campañas recibidas",
  pct_con_campania: "Pedidos con campaña",
  carritos_abandonados: "Carritos abandonados",
  antiguedad: "Antigüedad como cliente (días)",
  longitud: "Días entre su primera y última compra",
  intervalo_medio: "Días promedio entre compras",
  dias_entrega_medio: "Días promedio de entrega",
  n_subcategorias: "Subcategorías compradas",
  edad: "Edad",
  // Regresión de ventas por producto
  ventas_media_historica: "Venta media histórica",
  precio_lista: "Precio de lista",
  descuento_max: "Descuento máximo del mes",
  ventas_media_3m: "Venta media de 3 meses",
  ventas_lag1: "Ventas del mes anterior",
  ventas_lag2: "Ventas de hace 2 meses",
  ventas_lag3: "Ventas de hace 3 meses",
  ventas_lag12: "Ventas de hace 12 meses",
  costo: "Costo",
  categoria: "Categoría",
  stock_inicial: "Stock inicial",
  quiebre_lag1: "Quiebre de stock del mes anterior",
  mes_del_anio: "Mes del año",
  marca: "Marca",
  dias_campania: "Días con campaña",
  compradores_lag1: "Compradores del mes anterior",
  periodo: "Tendencia (periodo)",
};

export const negocio = (v: string | null | undefined) => (v ? VARIABLE_NEGOCIO[v] ?? v : "—");

/** Formato del valor de una variable según su tipo. */
export function valorVariable(v: string, x: number | null | undefined): string {
  if (x === null || x === undefined) return "sin dato";
  if (["pct_retraso", "pct_con_campania", "tasa_apertura", "tasa_clic", "tasa_devolucion"].includes(v)) return `${(x * 100).toFixed(1).replace(".", ",")} %`;
  if (["ticket_medio", "ticket_max", "monetario", "monetario_180d"].includes(v)) return `S/ ${Math.round(x).toLocaleString("es-PE").replace(/,/g, " ")}`;
  if (v === "puntuacion_media") return x.toFixed(1).replace(".", ",");
  if (Number.isInteger(x)) return String(x).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return x.toFixed(1).replace(".", ",");
}
