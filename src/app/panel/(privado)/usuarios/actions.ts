"use server";

import { FunctionsHttpError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { requerirGerencia } from "@/lib/auth/requerir-perfil";
import {
  esquemaEstadoUsuario,
  esquemaInvitacion,
  esquemaRolUsuario,
  type DatosEstadoUsuario,
  type DatosInvitacion,
  type DatosRolUsuario,
} from "@/lib/schemas/usuarios";
import { createClient } from "@/lib/supabase/server";

type Resultado = { ok: true } | { error: string };

// P0001: mensaje propio de la base (no cambiarse a sí mismo, dejar una gerencia activa)
function errorDeBase(error: { code?: string; message: string } | null, generico: string) {
  if (!error) return null;
  return { error: error.code === "P0001" ? error.message : generico };
}

export async function invitarUsuario(datos: DatosInvitacion): Promise<Resultado> {
  await requerirGerencia();
  const validado = esquemaInvitacion.safeParse(datos);
  if (!validado.success) return { error: "Revisa los datos del formulario." };

  const supabase = await createClient();
  const { error } = await supabase.functions.invoke("invitar-usuario", { body: validado.data });
  if (error) {
    const cuerpo =
      error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null;
    return { error: cuerpo?.error ?? "No pudimos enviar la invitación. Inténtalo de nuevo." };
  }

  revalidatePath("/panel/usuarios");
  return { ok: true };
}

export async function cambiarEstadoUsuario(datos: DatosEstadoUsuario): Promise<Resultado> {
  await requerirGerencia();
  const validado = esquemaEstadoUsuario.safeParse(datos);
  if (!validado.success) return { error: "Datos no válidos." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("cambiar_estado_usuario", {
    p_usuario: validado.data.id,
    p_activo: validado.data.activo,
  });
  const fallo = errorDeBase(error, "No pudimos actualizar el usuario.");
  if (fallo) return fallo;

  revalidatePath("/panel/usuarios");
  return { ok: true };
}

export async function cambiarRolUsuario(datos: DatosRolUsuario): Promise<Resultado> {
  await requerirGerencia();
  const validado = esquemaRolUsuario.safeParse(datos);
  if (!validado.success) return { error: "Datos no válidos." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("cambiar_rol_usuario", {
    p_usuario: validado.data.id,
    p_rol: validado.data.rol,
  });
  const fallo = errorDeBase(error, "No pudimos cambiar el rol.");
  if (fallo) return fallo;

  revalidatePath("/panel/usuarios");
  return { ok: true };
}
