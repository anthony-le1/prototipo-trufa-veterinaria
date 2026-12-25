import type { Metadata } from "next";
import Link from "next/link";
import { PantallaAcceso } from "@/components/panel/pantalla-acceso";
import { FormularioRecuperar } from "./formulario-recuperar";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default async function RecuperarPage({
  searchParams,
}: {
  searchParams: Promise<{ motivo?: string }>;
}) {
  const { motivo } = await searchParams;

  return (
    <PantallaAcceso
      titulo="Recuperar contraseña"
      descripcion="Te enviaremos un enlace a tu correo."
    >
      {motivo === "enlace" && (
        <p role="alert" className="text-sm text-destructive">
          Ese enlace ya se usó o venció. Pide uno nuevo.
        </p>
      )}
      <FormularioRecuperar />
      <Link href="/panel/acceso" className="inline-block py-2 text-center text-sm underline">
        Volver al acceso
      </Link>
    </PantallaAcceso>
  );
}
