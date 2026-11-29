import { useMemo, useState } from "react";
import type { EChartsOption } from "echarts";
import { MousePointerClick } from "lucide-react";
import { useApi } from "@/api/hooks";
import type { Grafos, NodoGrafo } from "@/api/tipos";
import { PageHeader } from "@/components/layout/PageHeader";
import { FilaKpi, KpiCard } from "@/components/KpiCard";
import { ChartCard } from "@/components/ChartCard";
import { DataTable, type Columna } from "@/components/DataTable";
import { EmptyState, EsqueletoPagina, ErrorState, MethodNote } from "@/components/Avisos";
import { Id } from "@/components/Insignias";
import { Deslizador, Selector, Tarjeta, TituloTarjeta } from "@/components/ui";
import { Grafico } from "@/charts/Grafico";
import { COLORS, COMUNIDAD_COLOR } from "@/charts/theme";
import { entero, metrica, numero, pct, soles } from "@/lib/format";
import { COMUNIDADES } from "@/lib/umbrales";
import { useParametro } from "@/lib/useParametro";

const MAX_NODOS = 150;

export default function Relaciones() {
  const { data, error, isLoading, refetch } = useApi<Grafos>("/api/grafos");
  const cabecera = <PageHeader titulo="Relaciones entre productos" pregunta="¿Qué productos y deportes están conectados?" />;
  if (isLoading) return <>{cabecera}<EsqueletoPagina /></>;
  if (error || !data) return <>{cabecera}<ErrorState error={error} reintentar={refetch} /></>;
  return <Contenido g={data} />;
}

function Contenido({ g }: { g: Grafos }) {
  const [com, setCom] = useParametro("comunidad");
  const [pesoTxt, setPeso] = useParametro("peso", "8");
  const [sel, setSel] = useState<string | null>(null);
  const peso = Number(pesoTxt) || 8;
  const comunidad = com === "" ? null : Number(com);
  const maxPeso = Math.max(...g.aristas.map((a) => a.pedidos));

  const { nodos, aristas } = useMemo(() => {
    // Con todas las comunidades se toman los más centrales de cada una, para que ninguna quede fuera
    const grupos = comunidad === null ? Object.keys(COMUNIDADES).map(Number) : [comunidad];
    const porGrupo = Math.ceil(MAX_NODOS / grupos.length);
    const candidatos = grupos.flatMap((c) => g.nodos.filter((n) => n.comunidad === c).sort((a, b) => b.pagerank - a.pagerank).slice(0, porGrupo));
    const ids = new Set(candidatos.map((n) => n.producto_id));
    const ar = g.aristas.filter((a) => a.pedidos >= peso && ids.has(a.origen) && ids.has(a.destino));
    const conectados = new Set(ar.flatMap((a) => [a.origen, a.destino]));
    return { nodos: candidatos.filter((n) => conectados.has(n.producto_id)), aristas: ar };
  }, [g, comunidad, peso]);

  const nodoSel = sel ? g.nodos.find((n) => n.producto_id === sel) ?? null : null;
  const vecinos = useMemo(() => {
    if (!sel) return [];
    const porId = new Map(g.nodos.map((n) => [n.producto_id, n]));
    return g.aristas.filter((a) => a.origen === sel || a.destino === sel).sort((a, b) => b.pedidos - a.pedidos).slice(0, 5)
      .map((a) => ({ nodo: porId.get(a.origen === sel ? a.destino : a.origen)!, pedidos: a.pedidos }));
  }, [g, sel]);

  const maxPr = Math.max(...g.nodos.map((n) => n.pagerank));
  const opcion = useMemo<EChartsOption>(() => ({
    tooltip: { formatter: (p: any) => (p.dataType === "edge" ? `${p.data.source} y ${p.data.target}<br/>${entero(p.data.value)} pedidos en común` : `<b>${p.data.nombre}</b><br/>${p.data.id} · ${COMUNIDADES[p.data.comunidad]}<br/>PageRank ${numero(p.data.pagerank, 4)}`) },
    series: [{
      type: "graph",
      layout: "force",
      roam: true,
      draggable: true,
      data: nodos.map((n) => ({ id: n.producto_id, name: n.producto_id, nombre: n.nombre, comunidad: n.comunidad, pagerank: n.pagerank, symbolSize: 6 + 22 * Math.sqrt(n.pagerank / maxPr), itemStyle: { color: COMUNIDAD_COLOR[n.comunidad], borderColor: n.producto_id === sel ? COLORS.ink900 : "#fff", borderWidth: n.producto_id === sel ? 2.5 : 1 } })),
      links: aristas.map((a) => ({ source: a.origen, target: a.destino, value: a.pedidos, lineStyle: { width: 0.4 + (2.6 * (a.pedidos - peso)) / Math.max(1, maxPeso - peso) } })),
      lineStyle: { color: COLORS.line300, opacity: 0.4, curveness: 0 },
      force: { repulsion: 55, edgeLength: [20, 70], gravity: 0.22, layoutAnimation: false },
      emphasis: { focus: "adjacency", lineStyle: { opacity: 0.9, color: COLORS.ink500 } },
      label: { show: false },
    }],
  }), [nodos, aristas, sel, peso, maxPeso, maxPr]);

  const columnas = useMemo<Columna<NodoGrafo>[]>(() => [
    { accessorKey: "producto_id", header: "Producto", cell: (c) => <button onClick={() => setSel(c.getValue())} className="text-primary-700 hover:underline"><Id>{c.getValue()}</Id></button> },
    { accessorKey: "nombre", header: "Nombre", cell: (c) => <span className="text-ink-900">{c.getValue()}</span> },
    { accessorKey: "comunidad", header: "Comunidad", cell: (c) => <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><span aria-hidden className="size-2.5 rounded-full" style={{ background: COMUNIDAD_COLOR[c.getValue()] }} />{COMUNIDADES[c.getValue()]}</span> },
    { accessorKey: "grado", header: "Conexiones", meta: { derecha: true }, cell: (c) => entero(c.getValue()) },
    { accessorKey: "pagerank", header: "PageRank", meta: { derecha: true }, cell: (c) => numero(c.getValue(), 4) },
    { accessorKey: "intermediacion", header: "Intermediación", meta: { derecha: true }, cell: (c) => numero(c.getValue(), 3) },
  ], []);

  const co = g.comunidades;
  return (
    <>
      <PageHeader
        titulo="Relaciones entre productos"
        pregunta="¿Qué productos y deportes están conectados?"
        acciones={<Selector etiqueta="Comunidad" etiquetaVisible value={com} alCambiar={(x) => { setCom(x || null); setSel(null); }} opciones={[{ valor: "", texto: "Todas" }, ...Object.entries(COMUNIDADES).map(([k, v]) => ({ valor: k, texto: v }))]} />}
      />
      <FilaKpi>
        <KpiCard etiqueta="Modularidad" valor={metrica(co.modularidad)} contexto={`Fuerza de las comunidades; al azar ${metrica(co.referencia_azar.modularidad_media)}`} ayuda="Modularidad: qué tan separadas están las comunidades (más conexiones dentro que entre ellas). Meta del proyecto: mayor que 0,3." />
        <KpiCard etiqueta="Comunidades" valor={entero(co.n)} contexto={co.perfil.map((p) => `${COMUNIDADES[p.comunidad]} ${pct(p.ingresos_pct, 0)}`).join(" · ")} />
        <KpiCard etiqueta="Aristas de compra" valor={entero(g.heterogeneo.aristas_compra)} contexto={`${entero(g.heterogeneo.clientes)} clientes y ${entero(g.heterogeneo.productos)} productos`} />
        <KpiCard etiqueta="Productos conectados" valor={entero(g.producto_producto.nodos)} contexto={`${entero(g.producto_producto.aristas)} pares con ${g.producto_producto.umbral_pedidos} o más pedidos en común`} />
      </FilaKpi>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-8"
          titulo="Los productos se agrupan en tres comunidades deportivas"
          subtitulo={`${entero(nodos.length)} productos más centrales de cada comunidad y ${entero(aristas.length)} conexiones; tamaño según PageRank`}
          fuente="Arrastra para mover, usa la rueda para acercar y haz clic en un producto para ver su detalle"
          nombreArchivo="grafo_productos"
          acciones={null}
        >
          <div className="mb-3 flex flex-wrap items-end gap-6">
            <Deslizador className="w-64" etiqueta="Pedidos en común (mínimo)" valor={peso} min={5} max={Math.min(20, maxPeso)} paso={1} alCambiar={(x) => setPeso(String(x))} formato={(x) => entero(x)} />
            <div className="flex flex-wrap gap-4 text-caption text-ink-700">
              {Object.entries(COMUNIDADES).map(([k, v]) => <span key={k} className="inline-flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-full" style={{ background: COMUNIDAD_COLOR[Number(k)] }} />{v}</span>)}
            </div>
          </div>
          <div className="hidden md:block">
            {nodos.length ? (
              <Grafico opcion={opcion} alto={520} etiqueta={`Grafo de ${nodos.length} productos y ${aristas.length} conexiones agrupados en comunidades.`} eventos={{ click: (p: any) => p.dataType === "node" && setSel(p.data.id) }} />
            ) : (
              <EmptyState titulo="Ninguna conexión cumple el filtro" descripcion="Baja el mínimo de pedidos en común." />
            )}
          </div>
          <p className="text-body-sm text-ink-500 md:hidden">En pantallas pequeñas el grafo se reemplaza por la tabla de productos centrales.</p>
        </ChartCard>

        <Tarjeta className="p-6 lg:col-span-4">
          <TituloTarjeta titulo="Detalle del producto" subtitulo="Haz clic en un nodo o en la tabla" />
          {nodoSel ? (
            <div>
              <Id className="text-primary-700">{nodoSel.producto_id}</Id>
              <p className="mt-0.5 text-h3 font-semibold text-ink-900">{nodoSel.nombre}</p>
              <p className="text-body-sm text-ink-500">{nodoSel.categoria} · {nodoSel.subcategoria} · {soles(nodoSel.precio_lista, 2)}</p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-body-sm"><span aria-hidden className="size-2.5 rounded-full" style={{ background: COMUNIDAD_COLOR[nodoSel.comunidad] }} />Comunidad: {COMUNIDADES[nodoSel.comunidad]}</p>
              <dl className="mt-4 grid grid-cols-3 gap-3 border-y border-line-200 py-3 text-caption text-ink-500">
                <div><dt>PageRank</dt><dd className="text-body font-semibold text-ink-900 tabular">{numero(nodoSel.pagerank, 4)}</dd></div>
                <div><dt>Conexiones</dt><dd className="text-body font-semibold text-ink-900 tabular">{entero(nodoSel.grado)}</dd></div>
                <div><dt>Pedidos en común</dt><dd className="text-body font-semibold text-ink-900 tabular">{entero(nodoSel.fuerza)}</dd></div>
              </dl>
              <p className="mt-4 text-body-sm font-semibold text-ink-900">Vecinos más fuertes</p>
              <ul className="mt-2 space-y-2">
                {vecinos.map((v) => (
                  <li key={v.nodo.producto_id}>
                    <button onClick={() => setSel(v.nodo.producto_id)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-body-sm hover:bg-surface-100">
                      <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: COMUNIDAD_COLOR[v.nodo.comunidad] }} />
                      <span className="flex-1 truncate text-ink-900">{v.nodo.nombre}</span>
                      <span className="text-caption text-ink-500 tabular">{entero(v.pedidos)} pedidos</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <EmptyState icono={<MousePointerClick className="size-10" aria-hidden />} titulo="Ningún producto seleccionado" descripcion="El detalle muestra su comunidad, su centralidad y con qué otros productos se compra más." />
          )}
        </Tarjeta>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Tarjeta className="p-6 lg:col-span-8">
          <h2 className="mb-4 text-h3 font-semibold">Productos más centrales{comunidad !== null ? ` en ${COMUNIDADES[comunidad]}` : " por comunidad"}</h2>
          <DataTable etiqueta="Productos más centrales" datos={g.nodos.filter((n) => comunidad === null || n.comunidad === comunidad)} columnas={columnas} ordenInicial={[{ id: "pagerank", desc: true }]} buscar={{ placeholder: "Buscar producto" }} claveFila={(n) => n.producto_id} alClicFila={(n) => setSel(n.producto_id)} />
        </Tarjeta>
        <Tarjeta className="p-6 lg:col-span-4">
          <TituloTarjeta titulo="Patrones frecuentes" subtitulo="Combinaciones de 3 subcategorías y cuántas veces superan al azar" />
          <ul className="divide-y divide-line-200">
            {g.patrones_frecuentes.slice(0, 6).map((p) => (
              <li key={p.patron} className="py-2.5 first:pt-0">
                <p className="text-body-sm text-ink-900">{p.patron}</p>
                <p className="text-caption text-ink-500 tabular">{entero(p.pedidos)} pedidos · {numero(p.veces_sobre_azar, 1)} veces más que al azar</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t border-line-200 pt-3 text-caption text-ink-500">El {pct(g.clientes_relacionados.vecino_comparte_deporte_pct, 0)} de los clientes comparte deporte con su cliente más parecido (al azar: {pct(g.clientes_relacionados.azar_comparte_deporte_pct, 0)}).</p>
        </Tarjeta>
      </div>

      <MethodNote className="mt-6" resumen={`Louvain sobre la red producto-producto · modularidad ${metrica(co.modularidad)}`}>
        <p>Dos productos se conectan si aparecen juntos en {g.producto_producto.umbral_pedidos} o más pedidos; el peso de la conexión es el número de pedidos en común.</p>
        <p>Las comunidades se detectaron con el algoritmo de Louvain. Modularidad {metrica(co.modularidad)} frente a {metrica(co.referencia_azar.modularidad_media)} con compras al azar; ARI de {metrica(co.estabilidad.ari_medio)} entre semillas.</p>
        <p>PageRank mide qué tan central es un producto en la red; la intermediación, cuánto conecta comunidades distintas.</p>
      </MethodNote>
    </>
  );
}
