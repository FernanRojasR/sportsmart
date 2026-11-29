import { Link } from "react-router-dom";
import { MapPinOff } from "lucide-react";
import { EmptyState } from "@/components/Avisos";
import { PageHeader } from "@/components/layout/PageHeader";
import { Tarjeta } from "@/components/ui";

export default function NoEncontrada() {
  return (
    <>
      <PageHeader titulo="Página no encontrada" />
      <Tarjeta>
        <EmptyState
          icono={<MapPinOff className="size-12" strokeWidth={1.5} aria-hidden />}
          titulo="Esta página no existe"
          descripcion="Puede que el enlace esté incompleto o que la página se haya movido."
          accion={
            <Link to="/" className="inline-flex h-9 items-center rounded-md bg-primary-700 px-4 text-body-sm font-medium text-white hover:bg-primary-900">
              Ir al inicio
            </Link>
          }
        />
      </Tarjeta>
    </>
  );
}
