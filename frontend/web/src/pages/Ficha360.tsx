import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import type { EChartsOption } from "echarts";
import { ArrowRight, Check, ChevronRight, Copy, ScrollText, Search, Star, UserRound } from "lucide-react";
import { toast } from "sonner";
import { apiPost, type ApiError } from "@/api/client";
import { useApi, useMeta } from "@/api/hooks";
import type { FichaCliente, Prediccion } from "@/api/tipos";
import { PageHeader } from "@/components/layout/PageHeader";
import { FilaKpi, KpiCard } from "@/components/KpiCard";
import { ChartCard } from "@/components/ChartCard";
import { EmptyState, ErrorState, EsqueletoPagina, InsightCallout } from "@/components/Avisos";
import { Id, NivelBadge, SegmentBadge, SentimientoBadge, StatusBadge } from "@/components/Insignias";
import { Boton, Entrada, Esqueleto, Tarjeta, TituloTarjeta } from "@/components/ui";
import { Grafico } from "@/charts/Grafico";
import { RiskGauge } from "@/charts/RiskGauge";
import { ShapWaterfall, lecturaShap } from "@/charts/ShapWaterfall";
import { COLORS, filaTooltip } from "@/charts/theme";
import { entero, fecha, mes, mesCorto, numero, pct, soles } from "@/lib/format";
import { cn } from "@/lib/cn";

const GENERO: Record<string, string> = { F: "Mujer", M: "Hombre", "No declarado": "Género no declarado" };

export default function Ficha360() {
  const { id } = useParams();
  if (!id) return <Buscador />;
  return <Ficha id={id.toUpperCase()} />;
}

function Buscador() {
  const navegar = useNavigate();
  const meta = useMeta();
  const [q, setQ] = useState("");
  const ej = meta.data?.ejemplos;
  const ejemplos = ej ? [
    { id: ej.riesgo_alto, titulo: "Cliente valioso con riesgo alto", texto: "Riesgo, motivos SHAP y qué ofrecerle" },
    { id: ej.riesgo_bajo, titulo: "Cliente valioso con riesgo bajo", texto: "Qué lo mantiene comprando" },
    ...(ej.sin_compras ? [{ id: ej.sin_compras, titulo: "Registrado sin compras", texto: "Cómo se ve un cliente sin historial" }] : []),
  ] : [];
  return (
    <>
      <PageHeader titulo="Ficha 360° del cliente" pregunta="¿Quién es este cliente, qué riesgo tiene, por qué y qué le ofrecemos?" />
      <Tarjeta className="p-6">
        <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) navegar(`/clientes/${q.trim().toUpperCase()}`); }} className="flex max-w-xl flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1">
            <label htmlFor="codigo" className="text-body-sm font-semibold text-ink-900">Código de cliente</label>
            <div className="relative mt-1.5">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
              <Entrada id="codigo" value={q} onChange={(e) => setQ(e.target.value)} placeholder="C00112" className="w-full pl-9 font-mono" autoFocus />
            </div>
          </div>
          <Boton variante="primario" type="submit" tam="grande" className="h-10" disabled={!q.trim()}>Ver ficha</Boton>
        </form>
        <p className="mt-2 text-caption text-ink-500">También puedes usar el buscador superior con Ctrl + K desde cualquier pantalla.</p>
      </Tarjeta>
      <h2 className="mt-8 mb-4 text-h2 font-semibold">Clientes de ejemplo para la demostración</h2>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {ejemplos.map((e) => (
          <Link key={e.id} to={`/clientes/${e.id}`} className="group rounded-lg border border-line-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
            <Id className="text-primary-700">{e.id}</Id>
            <p className="mt-1 font-semibold text-ink-900">{e.titulo}</p>
            <p className="text-body-sm text-ink-500">{e.texto}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-body-sm font-medium text-primary-700">Abrir ficha <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
          </Link>
        ))}
      </div>
    </>
  );
}

function Ficha({ id }: { id: string }) {
  const { data, error, isLoading, refetch } = useApi<FichaCliente>(`/api/clientes/${id}`);
  if (isLoading) return <><PageHeader titulo="Ficha 360° del cliente" /><EsqueletoPagina /></>;
  if (error?.status === 404)
    return (
      <>
        <PageHeader titulo="Ficha 360° del cliente" />
        <Tarjeta><EmptyState titulo={`No encontramos al cliente ${id}`} descripcion="Revisa el código o busca por otro." accion={<Link to="/clientes" className="inline-flex h-9 items-center rounded-md bg-primary-700 px-4 text-body-sm font-medium text-white hover:bg-primary-900">Buscar otro cliente</Link>} /></Tarjeta>
      </>
    );
  if (error || !data) return <><PageHeader titulo="Ficha 360° del cliente" /><ErrorState error={error} reintentar={refetch} /></>;
  return <Contenido f={data} />;
}

function Contenido({ f }: { f: FichaCliente }) {
  const navegar = useNavigate();
  const p = f.perfil;
  const k = f.kpis;
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(p.cliente_id); setCopiado(true); setTimeout(() => setCopiado(false), 1500); } catch { toast.error("No se pudo copiar el código"); }
  };
  const datos = [p.genero ? GENERO[p.genero] ?? p.genero : null, p.edad ? `${numero(p.edad, 0)} años` : null, p.departamento, p.canal_adquisicion ? `Canal: ${p.canal_adquisicion}` : null, p.deporte_preferido ? `Deporte: ${p.deporte_preferido}` : null].filter(Boolean);
  const anios = p.anios_cliente >= 1 ? `hace ${numero(Math.floor(p.anios_cliente), 0)} ${Math.floor(p.anios_cliente) === 1 ? "año" : "años"}` : "hace menos de un año";

  return (
    <>
      <PageHeader titulo="Ficha 360° del cliente" pregunta="¿Quién es este cliente, qué riesgo tiene, por qué y qué le ofrecemos?" />
      <Tarjeta className="flex flex-wrap items-center gap-5 p-6">
        <span aria-hidden className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700"><UserRound className="size-7" strokeWidth={1.75} /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Id className="text-h2 font-semibold text-ink-900">{p.cliente_id}</Id>
            <span className="text-body text-ink-700">{datos.join(" · ")}</span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm text-ink-500">
            <SegmentBadge segmento={p.segmento} />
            <span>Cliente desde {anios} ({fecha(p.fecha_registro)})</span>
            {p.atipico_dbscan ? <StatusBadge tono="info">Gasto atípico</StatusBadge> : null}
          </div>
        </div>
        <div className="flex gap-2">
          <Boton onClick={copiar} aria-live="polite">{copiado ? <Check className="size-4 text-success-700" aria-hidden /> : <Copy className="size-4" aria-hidden />}{copiado ? "Copiado" : "Copiar ID"}</Boton>
          <Boton onClick={() => navegar(`/clientes/${f.siguiente}`)} title={f.activo ? "Siguiente cliente por riesgo" : "Siguiente cliente"}>Siguiente <ChevronRight className="size-4" aria-hidden /></Boton>
        </div>
      </Tarjeta>

      {!p.con_compras ? (
        <InsightCallout className="mt-6" titulo="Registrado sin compras válidas">
          No aplica segmentación ni riesgo de abandono. {f.recomendacion.replace("Cliente registrado sin compras válidas. ", "")}
        </InsightCallout>
      ) : (
        <>
          <FilaKpi className="mt-6">
            <KpiCard etiqueta="Pedidos" valor={entero(k.pedidos)} contexto={`Ticket promedio ${soles(k.ticket_medio)}`} />
            <KpiCard etiqueta="Gasto total" valor={soles(k.gasto)} contexto="Pedidos válidos desde 2023" />
            <KpiCard etiqueta="Días sin comprar" valor={entero(k.recencia)} contexto={f.activo ? "Comprador activo (180 días o menos)" : "Inactivo: más de 180 días"} />
            <KpiCard etiqueta="CLV estimado" valor={soles(k.clv)} contexto="Valor futuro esperado" ayuda="Lo que se espera que el cliente gaste en el futuro, según su margen anual y la retención." />
          </FilaKpi>
          {f.activo ? <RiesgoCliente id={p.cliente_id} /> : (
            <Tarjeta className="mt-6 p-6">
              <TituloTarjeta titulo="Riesgo de abandono" subtitulo="El modelo evalúa a compradores activos" />
              <div className="flex items-center gap-3"><NivelBadge nivel={null} /><p className="text-body-sm text-ink-700">Lleva {entero(k.recencia)} días sin comprar: ya se considera inactivo, por eso no se calcula su riesgo. La acción es reactivarlo.</p></div>
            </Tarjeta>
          )}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Ofertas f={f} />
            <Opiniones f={f} />
          </div>
          <Historial f={f} />
          <InsightCallout className="mt-6" titulo="Recomendación">{f.recomendacion}</InsightCallout>
        </>
      )}
    </>
  );
}

function RiesgoCliente({ id }: { id: string }) {
  // useQuery evita registrar dos veces la misma predicción al volver a la ficha
  const q = useQuery<Prediccion, ApiError>({ queryKey: ["prediccion", id], queryFn: () => apiPost<Prediccion>("/api/clasificacion/predecir", { cliente_id: id }), staleTime: Infinity, retry: false });
  if (q.isLoading)
    return (
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Esqueleto className="h-72 rounded-lg lg:col-span-4" />
        <Esqueleto className="h-72 rounded-lg lg:col-span-8" />
      </div>
    );
  if (q.error || !q.data) return <div className="mt-6"><ErrorState titulo="No pudimos calcular el riesgo" error={q.error} reintentar={() => q.refetch()} /></div>;
  const r = q.data;
  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
      <Tarjeta className="flex flex-col p-6 lg:col-span-4">
        <TituloTarjeta titulo="Riesgo de abandono" subtitulo="Probabilidad de no comprar en los próximos 180 días" />
        <RiskGauge probabilidad={r.probabilidad} alto={190} />
        <div className="flex flex-col items-center gap-2">
          <NivelBadge nivel={r.nivel} />
          <p className="text-caption text-ink-500">Modelo {r.modelo} <span className="font-mono">v{r.version}</span></p>
          {r.id_log ? (
            <Link to={`/modelos/auditoria?resaltar=${r.id_log}`} className="inline-flex items-center gap-1.5 rounded-full bg-surface-100 px-3 py-1 text-caption font-medium text-ink-700 hover:bg-primary-50 hover:text-primary-700">
              <ScrollText className="size-3.5" aria-hidden /> Registrado en auditoría (n.° {r.id_log})
            </Link>
          ) : null}
        </div>
      </Tarjeta>
      <ChartCard className="lg:col-span-8" titulo="¿Por qué?" subtitulo={lecturaShap(r)} fuente={<>Valores SHAP en puntos porcentuales · <Link to={`/modelos/explicabilidad?cliente=${id}`} className="text-primary-700 hover:underline">Explicar con más detalle o simular cambios</Link></>} nombreArchivo={`shap_${id}`}>
        <ShapWaterfall e={r} clienteId={id} />
      </ChartCard>
    </div>
  );
}

function Ofertas({ f }: { f: FichaCliente }) {
  const max = Math.max(...f.ofertas.map((o) => o.lift), 1);
  return (
    <Tarjeta className="p-6">
      <TituloTarjeta titulo="Qué ofrecerle" subtitulo="Productos que suelen comprarse con lo que ya compra (reglas de asociación)" />
      {f.subcategorias.length ? (
        <p className="mb-4 text-body-sm text-ink-700">Compra: <span className="text-ink-900">{f.subcategorias.slice(0, 4).map((s) => s.subcategoria).join(", ")}</span></p>
      ) : null}
      {f.ofertas.length ? (
        <ul className="space-y-3">
          {f.ofertas.map((o) => (
            <li key={o.consecuente}>
              <div className="flex items-baseline justify-between gap-3 text-body-sm">
                <span className="font-semibold text-ink-900">{o.consecuente}</span>
                <span className="text-caption text-ink-500 tabular">fuerza {numero(o.lift, 1)} · {pct(o.confianza * 100, 0)} de probabilidad</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-surface-100"><div className="h-2 rounded-full bg-primary-600" style={{ width: `${(o.lift / max) * 100}%` }} /></div>
              <p className="mt-0.5 text-caption text-ink-500">Porque compra {o.antecedente.toLowerCase()}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body-sm text-ink-500">Ya compra todo lo que suele acompañar a sus productos; no hay una regla nueva que sugerir.</p>
      )}
    </Tarjeta>
  );
}

function Estrellas({ n }: { n: number | null }) {
  if (n === null) return null;
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${n} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cn("size-3.5", i <= n ? "fill-warning-500 text-warning-500" : "text-line-300")} aria-hidden />)}
    </span>
  );
}

function Opiniones({ f }: { f: FichaCliente }) {
  const media = f.opiniones.length ? f.opiniones.reduce((a, o) => a + o.puntaje, 0) / f.opiniones.length : null;
  return (
    <Tarjeta className="p-6">
      <TituloTarjeta titulo="Lo que opina" subtitulo="Sus opiniones más recientes, analizadas con minería de textos" acciones={media !== null ? <SentimientoBadge sentimiento={media > 0.2 ? "Positivo" : media < -0.2 ? "Negativo" : "Neutro"} /> : undefined} />
      {f.opiniones.length ? (
        <ul className="divide-y divide-line-200">
          {f.opiniones.map((o, i) => (
            <li key={i} className="py-3 first:pt-0">
              <div className="flex items-center gap-2 text-caption text-ink-500"><Estrellas n={o.puntuacion} /><span>{fecha(o.fecha)}</span></div>
              <p className="mt-1 text-body-sm text-ink-900">«{o.comentario}»</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(o.aspectos ?? "").split("|").filter(Boolean).map((a) => {
                  const [n, s] = a.split(":");
                  return <StatusBadge key={n} tono={s === "+" ? "exito" : s === "-" ? "peligro" : "neutro"}>{n} {s === "+" ? "positivo" : s === "-" ? "negativo" : "neutro"}</StatusBadge>;
                })}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body-sm text-ink-500">No ha dejado opiniones con comentario.</p>
      )}
    </Tarjeta>
  );
}

function Historial({ f }: { f: FichaCliente }) {
  const h = f.historial;
  const total = h.reduce((a, x) => a + x.ventas, 0);
  const activos = h.filter((x) => x.pedidos > 0).length;
  const opcion = useMemo<EChartsOption>(() => ({
    grid: { left: 8, right: 8, top: 12, bottom: 4, containLabel: true },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, formatter: (p: any) => `<div style="font-weight:600;margin-bottom:4px">${mes(p[0].axisValue)}</div>${filaTooltip(COLORS.primary, "Compras", soles(p[0].value))}${filaTooltip("transparent", "Pedidos", entero(h[p[0].dataIndex].pedidos))}` },
    xAxis: { type: "category", data: h.map((x) => x.mes), axisLabel: { formatter: (v: string) => (v.endsWith("-01") ? v.slice(0, 4) : ""), interval: 0 } },
    yAxis: { type: "value", axisLabel: { formatter: (v: number) => soles(v) } },
    series: [{ type: "bar", data: h.map((x) => x.ventas), itemStyle: { color: COLORS.primary, borderRadius: [3, 3, 0, 0] }, barMaxWidth: 14 }],
  }), [h]);
  return (
    <ChartCard
      className="mt-6"
      titulo={`Compró en ${activos} de los ${h.length} meses analizados`}
      subtitulo="Compras mensuales en soles, enero 2023 a septiembre 2026"
      fuente={`Total del periodo: ${soles(total)}`}
      nombreArchivo={`historial_${f.perfil.cliente_id}`}
      datos={{ columnas: ["Mes", "Pedidos", "Compras"], filas: h.filter((x) => x.pedidos > 0).map((x) => [mesCorto(x.mes), entero(x.pedidos), soles(x.ventas)]) }}
    >
      <Grafico opcion={opcion} alto={200} etiqueta={`Historial de compras mensual de ${f.perfil.cliente_id}: compró en ${activos} meses por un total de ${soles(total)}.`} />
    </ChartCard>
  );
}
