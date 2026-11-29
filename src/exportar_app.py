"""Exporta los datos compactos que usa la aplicación web (data/processed no se versiona).

Salidas en reports/app/: clientes.csv, historial.csv, subcategorias_cliente.csv, grafo_nodos.csv y grafo_aristas.csv.
Requiere haber ejecutado el pipeline y src.models.clasificacion.  Uso:  python -m src.exportar_app
"""
from itertools import combinations

import pandas as pd

from src.config import PROCESSED, REPORTS

APP = REPORTS / "app"
MIN_PEDIDOS_ARISTA = 5  # igual que src/models/grafos.py


def clientes() -> pd.DataFrame:
    c = pd.read_csv(PROCESSED / "clientes.csv")[["cliente_id", "edad", "genero", "departamento", "fecha_registro", "canal_adquisicion", "deporte_preferido", "edad_faltante"]]
    c["edad"] = c.edad.mask(c.edad_faltante.astype(bool)); c = c.drop(columns="edad_faltante")
    s = pd.read_csv(PROCESSED / "segmentos_clientes.csv")[["cliente_id", "recencia", "frecuencia", "monetario", "ticket_medio", "clv", "segmento", "atipico_dbscan"]]
    r = pd.read_csv(APP / "riesgo_clientes.csv")
    d = c.merge(s, on="cliente_id", how="left").merge(r, on="cliente_id", how="left")
    d["con_compras"] = d.segmento.notna()
    for col in ("monetario", "ticket_medio", "clv"):
        d[col] = d[col].round(2)
    return d.sort_values("cliente_id")


def historial(items: pd.DataFrame) -> pd.DataFrame:
    v = items[items.pedido_valido].assign(mes=lambda x: x.fecha_pedido.str[:7])
    return v.groupby(["cliente_id", "mes"]).agg(pedidos=("pedido_id", "nunique"), ventas=("importe", "sum")).round(2).reset_index()


def subcategorias(items: pd.DataFrame, n: int = 6) -> pd.DataFrame:
    v = items[items.pedido_valido]
    g = v.groupby(["cliente_id", "subcategoria"]).agg(unidades=("cantidad", "sum"), ultima=("fecha_pedido", "max")).reset_index()
    g["ultima"] = g.ultima.str[:10]
    return g.sort_values(["cliente_id", "ultima"], ascending=[True, False]).groupby("cliente_id").head(n)


def grafo(items: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    v = items[items.pedido_valido][["pedido_id", "producto_id"]].drop_duplicates()
    pares = {}
    for _, g in v.groupby("pedido_id").producto_id:
        for a, b in combinations(sorted(g), 2):
            pares[(a, b)] = pares.get((a, b), 0) + 1
    ar = pd.DataFrame([(a, b, n) for (a, b), n in pares.items() if n >= MIN_PEDIDOS_ARISTA], columns=["origen", "destino", "pedidos"])
    nodos = pd.read_csv(REPORTS / "grafo_productos.csv").merge(pd.read_csv(PROCESSED / "productos.csv")[["producto_id", "nombre", "precio_lista"]], on="producto_id", how="left")
    return nodos, ar.sort_values("pedidos", ascending=False)


def main() -> None:
    APP.mkdir(parents=True, exist_ok=True)
    items = pd.read_csv(PROCESSED / "ventas_items.csv", usecols=["pedido_id", "producto_id", "cliente_id", "fecha_pedido", "cantidad", "importe", "subcategoria", "pedido_valido"])
    salidas = {"clientes": clientes(), "historial": historial(items), "subcategorias_cliente": subcategorias(items)}
    salidas["grafo_nodos"], salidas["grafo_aristas"] = grafo(items)
    for n, df in salidas.items():
        df.to_csv(APP / f"{n}.csv", index=False)
        print(f"{n:22s} {df.shape}")


if __name__ == "__main__":
    main()
