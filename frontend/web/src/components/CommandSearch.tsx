import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CornerDownLeft, Search } from "lucide-react";
import { useBuscarClientes, useMeta } from "@/api/hooks";
import { cn } from "@/lib/cn";
import { Dialogo } from "./ui";
import { Id, NivelBadge, SegmentBadge } from "./Insignias";

/** Buscador global de clientes (Ctrl + K). Acepta el código y navega a su ficha 360°. */
export function CommandSearch({ abierto, cerrar }: { abierto: boolean; cerrar: () => void }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const navegar = useNavigate();
  const meta = useMeta();
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q), 150);
    return () => clearTimeout(t);
  }, [q]);
  const res = useBuscarClientes(debounced);

  useEffect(() => {
    if (abierto) { setQ(""); setSel(0); }
  }, [abierto]);
  useEffect(() => setSel(0), [debounced]);

  const ejemplos = meta.data?.ejemplos;
  const sugerencias = ejemplos
    ? [
        { id: ejemplos.riesgo_alto, texto: "Ejemplo: riesgo alto" },
        { id: ejemplos.riesgo_bajo, texto: "Ejemplo: riesgo bajo" },
        ...(ejemplos.sin_compras ? [{ id: ejemplos.sin_compras, texto: "Ejemplo: sin compras" }] : []),
      ]
    : [];
  const lista = q.trim() ? res.data ?? [] : [];
  const n = q.trim() ? lista.length : sugerencias.length;

  const ir = (id: string) => {
    cerrar();
    navegar(`/clientes/${id.trim().toUpperCase()}`);
  };

  const teclado = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(n - 1, s + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
    if (e.key === "Enter") {
      e.preventDefault();
      const elegido = q.trim() ? lista[sel]?.cliente_id : sugerencias[sel]?.id;
      if (elegido) ir(elegido);
      else if (/^C\d{3,6}$/i.test(q.trim())) ir(q);
    }
  };

  return (
    <Dialogo abierto={abierto} cerrar={cerrar} etiqueta="Buscar cliente">
      <div className="flex items-center gap-3 border-b border-line-200 px-4">
        <Search className="size-5 text-ink-500" aria-hidden />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={teclado}
          placeholder="Código de cliente, por ejemplo C00112"
          aria-label="Código de cliente"
          role="combobox"
          aria-expanded={n > 0}
          aria-controls="resultados-busqueda"
          aria-activedescendant={n > 0 ? `res-${sel}` : undefined}
          className="h-14 flex-1 bg-transparent text-body text-ink-900 outline-none placeholder:text-ink-400"
          style={{ boxShadow: "none" }}
        />
        <kbd className="rounded border border-line-200 px-1.5 py-0.5 text-[11px] font-semibold text-ink-500">Esc</kbd>
      </div>
      <ul id="resultados-busqueda" role="listbox" className="max-h-80 overflow-y-auto p-2">
        {!q.trim()
          ? sugerencias.map((s, i) => (
              <li key={s.id} id={`res-${i}`} role="option" aria-selected={sel === i}>
                <button onMouseEnter={() => setSel(i)} onClick={() => ir(s.id)} className={cn("flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left", sel === i && "bg-primary-50")}>
                  <Id className="text-ink-900">{s.id}</Id>
                  <span className="text-body-sm text-ink-500">{s.texto}</span>
                  {sel === i ? <CornerDownLeft className="ml-auto size-4 text-ink-400" aria-hidden /> : null}
                </button>
              </li>
            ))
          : lista.map((c, i) => (
              <li key={c.cliente_id} id={`res-${i}`} role="option" aria-selected={sel === i}>
                <button onMouseEnter={() => setSel(i)} onClick={() => ir(c.cliente_id)} className={cn("flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left", sel === i && "bg-primary-50")}>
                  <Id className="w-16 text-ink-900">{c.cliente_id}</Id>
                  <SegmentBadge segmento={c.segmento} className="flex-1" />
                  {c.nivel ? <NivelBadge nivel={c.nivel} /> : null}
                  <span className="hidden w-24 truncate text-caption text-ink-500 sm:block">{c.departamento ?? ""}</span>
                </button>
              </li>
            ))}
        {q.trim() && !res.isFetching && debounced === q && lista.length === 0 ? (
          <li className="px-3 py-6 text-center text-body-sm text-ink-500">No encontramos clientes con «{q.trim().toUpperCase()}». Revisa el código o busca por otro.</li>
        ) : null}
      </ul>
      <div className="flex items-center gap-4 border-t border-line-200 bg-surface-100 px-4 py-2 text-caption text-ink-500">
        <span>Flechas para elegir</span>
        <span>Enter para abrir la ficha 360°</span>
      </div>
    </Dialogo>
  );
}
