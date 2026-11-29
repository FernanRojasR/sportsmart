import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

/** Estado guardado en la URL (?segmento=…&horizonte=90) para compartir y recargar sin perder el contexto (§2.2). */
export function useParametro(nombre: string, porDefecto = ""): [string, (v: string | null) => void] {
  const [params, setParams] = useSearchParams();
  const valor = params.get(nombre) ?? porDefecto;
  const fijar = useCallback(
    (v: string | null) => {
      setParams((p) => {
        const n = new URLSearchParams(p);
        if (v === null || v === "" || v === porDefecto) n.delete(nombre);
        else n.set(nombre, v);
        return n;
      }, { replace: true });
    },
    [nombre, porDefecto, setParams],
  );
  return [valor, fijar];
}
