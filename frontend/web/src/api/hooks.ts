import { useMutation, useQuery } from "@tanstack/react-query";
import { apiGet, apiPost, ApiError } from "./client";
import type { ClienteBusqueda, Meta } from "./tipos";

/** Consulta GET cacheada. Los reportes no cambian durante la sesión, así que no se vuelven a pedir. */
export function useApi<T>(ruta: string | null, opciones: { refrescar?: boolean } = {}) {
  return useQuery<T, ApiError>({
    queryKey: [ruta],
    queryFn: () => apiGet<T>(ruta as string),
    enabled: ruta !== null,
    staleTime: opciones.refrescar ? 0 : Infinity,
    refetchOnWindowFocus: Boolean(opciones.refrescar),
    retry: (n, e) => e.status >= 500 && n < 1,
  });
}

export function usePost<E, S>(ruta: string) {
  return useMutation<S, ApiError, E>({ mutationFn: (cuerpo) => apiPost<S>(ruta, cuerpo) });
}

export const useMeta = () => useApi<Meta>("/api/meta");

export const useBuscarClientes = (q: string) => useApi<ClienteBusqueda[]>(q.trim().length >= 1 ? `/api/clientes/buscar?q=${encodeURIComponent(q.trim())}` : null);
