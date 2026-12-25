import { redirect } from "next/navigation";
import { cache } from "react";
import { esRol, ROLES_CON_DOS_PASOS } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";

// Sesión válida con perfil activo, sin exigir todavía el segundo factor.
// Solo para verificación y cambio de contraseña; el resto del panel usa requerirPerfil().
export const requerirSesionConPerfil = cache(async () => {
  const supabase = await createClient();

  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/panel/acceso");

  // La política perfiles_lectura deja leer el propio perfil aunque falte el segundo factor
  const { data: fila } = await supabase
    .from("perfiles")
    .select("id, nombre, rol, negocio_id, activo")
    .eq("id", userId)
    .maybeSingle();

  if (!fila?.activo || !esRol(fila.rol)) redirect("/panel/sin-acceso");
  const perfil = { ...fila, rol: fila.rol };

  const segundoNivel = data.claims.aal === "aal2";
  const faltaSegundoFactor = ROLES_CON_DOS_PASOS.includes(perfil.rol) && !segundoNivel;

  // Sesión abierta con el enlace del correo (no con contraseña)
  const metodos = (data.claims.amr ?? []).map((m) => (typeof m === "string" ? m : m.method));
  const esRecuperacion =
    !metodos.includes("password") &&
    metodos.some((m) => m === "otp" || m === "recovery" || m === "invite");

  return { perfil, segundoNivel, faltaSegundoFactor, esRecuperacion };
});

export type Perfil = Awaited<ReturnType<typeof requerirSesionConPerfil>>["perfil"];

// Segunda capa de sesión (la primera es src/proxy.ts y la tercera, RLS). Llamar al inicio del
// layout Y de cada página de panel/(privado): Next los renderiza en paralelo.
export async function requerirPerfil() {
  const { perfil, faltaSegundoFactor, esRecuperacion } = await requerirSesionConPerfil();
  // El enlace del correo solo sirve para crear la contraseña, no para entrar al panel
  if (esRecuperacion) redirect("/panel/nueva-contrasena");
  if (faltaSegundoFactor) redirect("/panel/verificacion");
  return perfil;
}

// Para pantallas y acciones exclusivas de gerencia
export async function requerirGerencia() {
  const perfil = await requerirPerfil();
  if (perfil.rol !== "gerencia") redirect("/panel");
  return perfil;
}
