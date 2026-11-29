import { Activity, IdCard, LayoutDashboard, Lightbulb, MessageSquareText, PieChart, ScrollText, Share2, ShoppingBasket, SlidersHorizontal, TrendingUp, Trophy, UserX, type LucideIcon } from "lucide-react";

export interface ItemMenu {
  ruta: string;
  titulo: string;
  icono: LucideIcon;
  seccion: string | null;
  /** Prefijos de URL que activan el ítem. */
  activoEn?: string[];
}

/** Mapa del sitio (§2.1). */
export const MENU: ItemMenu[] = [
  { ruta: "/", titulo: "Inicio", icono: LayoutDashboard, seccion: null },
  { ruta: "/clientes/segmentos", titulo: "Segmentación", icono: PieChart, seccion: "Clientes" },
  { ruta: "/clientes/riesgo", titulo: "Riesgo de abandono", icono: UserX, seccion: "Clientes" },
  { ruta: "/clientes", titulo: "Ficha 360°", icono: IdCard, seccion: "Clientes", activoEn: ["/clientes/C"] },
  { ruta: "/ventas/pronostico", titulo: "Pronóstico", icono: TrendingUp, seccion: "Ventas" },
  { ruta: "/ventas/factores", titulo: "Factores de ventas", icono: SlidersHorizontal, seccion: "Ventas" },
  { ruta: "/productos/asociacion", titulo: "Compras conjuntas", icono: ShoppingBasket, seccion: "Productos" },
  { ruta: "/productos/relaciones", titulo: "Relaciones", icono: Share2, seccion: "Productos" },
  { ruta: "/opiniones", titulo: "Opiniones", icono: MessageSquareText, seccion: "Opiniones" },
  { ruta: "/modelos/evaluacion", titulo: "Evaluación", icono: Trophy, seccion: "Modelos" },
  { ruta: "/modelos/explicabilidad", titulo: "Explicabilidad", icono: Lightbulb, seccion: "Modelos" },
  { ruta: "/modelos/monitoreo", titulo: "Monitoreo", icono: Activity, seccion: "Modelos" },
  { ruta: "/modelos/auditoria", titulo: "Auditoría", icono: ScrollText, seccion: "Modelos" },
];

export function itemActivo(pathname: string): ItemMenu | undefined {
  const exacto = MENU.find((m) => m.ruta === pathname);
  if (exacto) return exacto;
  return MENU.find((m) => m.activoEn?.some((p) => pathname.startsWith(p)));
}

export function migas(pathname: string): string[] {
  const it = itemActivo(pathname);
  if (!it) return ["Página no encontrada"];
  if (it.ruta === "/") return ["Inicio"];
  return it.seccion && it.seccion !== it.titulo ? [it.seccion, it.titulo] : [it.titulo];
}
