"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { esquemaDueno, esquemaMascota, leerMascota, limpiarMascota } from "@/lib/schemas/mascotas";
import { createClient } from "@/lib/supabase/server";

export type EstadoFormulario = { ok?: string; error?: string } | null;

// Registra la mascota y, si el celular no existe, también al dueño. El negocio sale de la sesión.
export async function crearMascota(_: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const perfil = await requerirPerfil();
  const m = esquemaMascota.safeParse(leerMascota(fd));
  const d = esquemaDueno.safeParse({
    dueno_nombre: fd.get("dueno_nombre"),
    dueno_celular: fd.get("dueno_celular"),
    dueno_correo: fd.get("dueno_correo") ?? "",
  });
  if (!d.success) return { error: d.error.issues[0]?.message };
  if (!m.success) return { error: m.error.issues[0]?.message };

  const supabase = await createClient();
  let { data: dueno } = await supabase
    .from("duenos")
    .select("id")
    .eq("celular", d.data.dueno_celular)
    .maybeSingle();
  if (!dueno) {
    const r = await supabase
      .from("duenos")
      .insert({
        negocio_id: perfil.negocio_id,
        nombre: d.data.dueno_nombre,
        celular: d.data.dueno_celular,
        correo: d.data.dueno_correo || null,
      })
      .select("id")
      .single();
    if (r.error) return { error: "No pudimos guardar al dueño. Revisa los datos o tu rol." };
    dueno = r.data;
  }

  const { data, error } = await supabase
    .from("mascotas")
    .insert({ ...limpiarMascota(m.data), negocio_id: perfil.negocio_id, dueno_id: dueno.id })
    .select("id")
    .single();
  if (error) return { error: "No pudimos guardar la mascota." };

  revalidatePath("/panel/mascotas");
  redirect(`/panel/mascotas/${data.id}`);
}

export async function editarMascota(
  id: string,
  _: EstadoFormulario,
  fd: FormData,
): Promise<EstadoFormulario> {
  await requerirPerfil();
  const m = esquemaMascota.safeParse(leerMascota(fd));
  if (!m.success) return { error: m.error.issues[0]?.message };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("mascotas")
    .update(limpiarMascota(m.data))
    .eq("id", id)
    .select("id");
  if (error || !data?.length) return { error: "No pudimos guardar los cambios." };
  revalidatePath(`/panel/mascotas/${id}`);
  revalidatePath("/panel/agenda");
  return { ok: "Ficha guardada." };
}
