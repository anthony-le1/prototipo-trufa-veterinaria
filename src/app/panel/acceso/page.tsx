import type { Metadata } from "next";
import Link from "next/link";
import { PantallaAcceso } from "@/components/panel/pantalla-acceso";
import { FormularioAcceso } from "./formulario-acceso";

export const metadata: Metadata = { title: "Acceso al panel" };

export default async function AccesoPage({
  searchParams,
}: {
  searchParams: Promise<{ motivo?: string }>;
}) {
  const { motivo } = await searchParams;

  return (
    <PantallaAcceso titulo="Acceso al panel" descripcion="Ingresa con tu correo y contraseña.">
      {motivo === "inactividad" && (
        <p role="status" className="text-sm text-muted-foreground">
          Tu sesión se cerró por inactividad (30 minutos). Vuelve a ingresar.
        </p>
      )}
      {motivo === "contrasena" && (
        <p role="status" className="text-sm text-muted-foreground">
          Contraseña guardada. Ya puedes ingresar con ella.
        </p>
      )}
      <FormularioAcceso />
      <Link href="/panel/recuperar" className="inline-block py-2 text-center text-sm underline">
        ¿Olvidaste tu contraseña?
      </Link>
    </PantallaAcceso>
  );
}
