import type { Metadata } from "next";
import { PantallaAcceso } from "@/components/panel/pantalla-acceso";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Sin acceso" };

export default function SinAccesoPage() {
  return (
    <PantallaAcceso
      titulo="Tu cuenta no tiene acceso al panel"
      descripcion="Pide a gerencia que active tu usuario."
    >
      <form action="/panel/salir" method="post">
        <Button type="submit" variant="outline" className="w-full">
          Cerrar sesión
        </Button>
      </form>
    </PantallaAcceso>
  );
}
