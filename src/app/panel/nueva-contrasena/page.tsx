import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PantallaAcceso } from "@/components/panel/pantalla-acceso";
import { requerirSesionConPerfil } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";
import { FormularioContrasena } from "./formulario-contrasena";

export const metadata: Metadata = { title: "Nueva contraseña" };

export default async function NuevaContrasenaPage() {
  const { esRecuperacion, segundoNivel } = await requerirSesionConPerfil();
  // Solo se llega con el enlace del correo
  if (!esRecuperacion) redirect("/panel");

  const supabase = await createClient();
  const { data } = await supabase.auth.mfa.listFactors();
  const pideCodigo = !!data?.totp[0] && !segundoNivel;

  return (
    <PantallaAcceso
      titulo="Nueva contraseña"
      descripcion="Al guardar se cerrarán todas tus sesiones."
    >
      <FormularioContrasena pideCodigo={pideCodigo} />
    </PantallaAcceso>
  );
}
