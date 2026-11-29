import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Registra la escala tipográfica propia para que text-h1 y text-ink-900 no se consideren el mismo grupo.
const merge = extendTailwindMerge({
  extend: { classGroups: { "font-size": [{ text: ["display", "h1", "h2", "h3", "kpi", "body", "body-sm", "caption", "overline"] }] } },
});

export function cn(...entradas: ClassValue[]) {
  return merge(clsx(entradas));
}
