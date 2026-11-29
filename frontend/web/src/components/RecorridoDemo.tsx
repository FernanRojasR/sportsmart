import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Presentation, X } from "lucide-react";
import { useMeta } from "@/api/hooks";
import { Boton } from "./ui";
import { cn } from "@/lib/cn";

interface Paso { titulo: string; ruta: (ej: { alto: string }) => string; guion: string }

/** Guion de la sustentación (§8.14): seis pasos que recorren todas las técnicas. */
const PASOS: Paso[] = [
  { titulo: "Inicio", ruta: () => "/", guion: "Estado del negocio en 10 segundos: ventas, pronóstico, alertas y las 7 técnicas cumpliendo su meta." },
  { titulo: "Segmentación", ruta: () => "/clientes/segmentos", guion: "Los 3 tipos de clientes. Los Valiosos inactivos generaron el 57 % de las ventas: la mayor oportunidad." },
  { titulo: "Ficha 360°", ruta: (e) => `/clientes/${e.alto}`, guion: "Un cliente valioso con riesgo alto: por qué lo predice el modelo (SHAP), qué ofrecerle y qué opina." },
  { titulo: "Opiniones", ruta: () => "/opiniones", guion: "Analizar el comentario de ejemplo: el modelo separa la entrega (positiva) de la atención (negativa)." },
  { titulo: "Monitoreo", ruta: () => "/modelos/monitoreo", guion: "Drift por variable, desempeño en el tiempo y registro de versiones: el modelo está en vigilancia." },
  { titulo: "Auditoría", ruta: () => "/modelos/auditoria", guion: "Aparecen las predicciones que acabamos de hacer, con fecha, versión, entrada y salida." },
];

interface Ctx { activo: boolean; iniciar: () => void }
const Contexto = createContext<Ctx>({ activo: false, iniciar: () => {} });
export const useRecorrido = () => useContext(Contexto);

export function ProveedorRecorrido({ children }: { children: ReactNode }) {
  const [paso, setPaso] = useState<number | null>(null);
  const navegar = useNavigate();
  const meta = useMeta();
  const alto = meta.data?.ejemplos.riesgo_alto ?? "C08974";

  const ir = useCallback((i: number) => { setPaso(i); navegar(PASOS[i].ruta({ alto })); }, [alto, navegar]);
  const salir = useCallback(() => setPaso(null), []);

  useEffect(() => {
    if (paso === null) return;
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "Escape") salir();
      if (e.key === "ArrowRight" && e.altKey && paso < PASOS.length - 1) ir(paso + 1);
      if (e.key === "ArrowLeft" && e.altKey && paso > 0) ir(paso - 1);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [paso, ir, salir]);

  const valor = useMemo(() => ({ activo: paso !== null, iniciar: () => ir(0) }), [paso, ir]);
  return (
    <Contexto.Provider value={valor}>
      {children}
      {paso !== null ? (
        <aside role="dialog" aria-label="Recorrido de la demostración" className="fixed right-4 bottom-4 z-40 w-[min(380px,calc(100vw-2rem))] rounded-lg border border-line-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-line-200 px-4 py-3">
            <span className="flex items-center gap-2 text-body-sm font-semibold text-ink-900"><Presentation className="size-4 text-primary-700" aria-hidden /> Recorrido de la demo</span>
            <button onClick={salir} aria-label="Cerrar recorrido" className="rounded p-1 text-ink-500 hover:bg-surface-100"><X className="size-4" aria-hidden /></button>
          </div>
          <div className="px-4 py-3">
            <ol className="mb-3 flex gap-1" aria-label="Pasos">
              {PASOS.map((p, i) => (
                <li key={p.titulo} className="flex-1">
                  <button onClick={() => ir(i)} aria-label={`Paso ${i + 1}: ${p.titulo}`} aria-current={i === paso ? "step" : undefined} className={cn("h-1.5 w-full rounded-full", i <= paso ? "bg-primary-600" : "bg-line-200")} />
                </li>
              ))}
            </ol>
            <p className="text-caption text-ink-500">Paso {paso + 1} de {PASOS.length}</p>
            <p className="mt-0.5 text-h3 font-semibold text-ink-900">{PASOS[paso].titulo}</p>
            <p className="mt-1 text-body-sm text-ink-700">{PASOS[paso].guion}</p>
          </div>
          <div className="flex items-center justify-between border-t border-line-200 px-4 py-3">
            <Boton tam="compacto" variante="fantasma" disabled={paso === 0} onClick={() => ir(paso - 1)}><ChevronLeft className="size-4" aria-hidden /> Anterior</Boton>
            <span className="text-caption text-ink-500">Alt + flechas</span>
            {paso < PASOS.length - 1
              ? <Boton tam="compacto" variante="primario" onClick={() => ir(paso + 1)}>Siguiente <ChevronRight className="size-4" aria-hidden /></Boton>
              : <Boton tam="compacto" variante="primario" onClick={salir}>Terminar</Boton>}
          </div>
        </aside>
      ) : null}
    </Contexto.Provider>
  );
}
