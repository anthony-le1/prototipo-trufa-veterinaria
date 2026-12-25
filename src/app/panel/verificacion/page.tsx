import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PantallaAcceso } from "@/components/panel/pantalla-acceso";
import { Button } from "@/components/ui/button";
import { requerirSesionConPerfil } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";
import { Activacion } from "./activacion";
import { FormularioCodigo } from "./formulario-codigo";

export const metadata: Metadata = { title: "Verificación en dos pasos" };

export default async function VerificacionPage() {
  const { faltaSegundoFactor, esRecuperacion } = await requerirSesionConPerfil();
  if (esRecuperacion) redirect("/panel/nueva-contrasena");
  if (!faltaSegundoFactor) redirect("/panel");

  const supabase = await createClient();
  const { data } = await supabase.auth.mfa.listFactors();
  const factor = data?.totp[0];

  return (
    <PantallaAcceso
      titulo="Verificación en dos pasos"
      descripcion={
        factor
          ? "Escribe el código de tu app de autenticación."
          : "Actívala para proteger tu cuenta de gerencia."
      }
    >
      {factor ? <FormularioCodigo factorId={factor.id} /> : <Activacion />}
      <form action="/panel/salir" method="post">
        <Button type="submit" variant="ghost" className="w-full">
          Cerrar sesión
        </Button>
      </form>
    </PantallaAcceso>
  );
}
