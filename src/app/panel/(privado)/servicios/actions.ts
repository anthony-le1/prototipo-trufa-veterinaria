"use server";

import { revalidatePath } from "next/cache";
import { requerirGerencia } from "@/lib/auth/requerir-perfil";
import { esquemaExtra, esquemaServicio, leerFormularioServicio } from "@/lib/schemas/servicios";
import { createClient } from "@/lib/supabase/server";

export type EstadoFormulario = { ok?: string; error?: string } | null;

function primerError(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? "Revisa los datos del formulario.";
}

// 23505: nombre repetido en el mismo negocio
function mensajeBase(code: string | undefined) {
  return code === "23505"
    ? "Ya existe uno con ese nombre."
    : "No pudimos guardar los cambios. Inténtalo de nuevo.";
}

export async function guardarServicio(
  _: EstadoFormulario,
  fd: FormData,
): Promise<EstadoFormulario> {
  // El negocio sale de la sesión (regla 1): la política RLS lo exige al crear y editar
  const perfil = await requerirGerencia();
  const validado = esquemaServicio.safeParse(leerFormularioServicio(fd));
  if (!validado.success) return { error: primerError(validado.error) };
  const { id, tamanos, ...datos } = validado.data;

  const supabase = await createClient();
  const fila = {
    ...datos,
    descripcion: datos.descripcion || null,
    imagen: datos.imagen || null,
  };

  const resultado = id
    ? await supabase.from("servicios").update(fila).eq("id", id).select("id").single()
    : await supabase
        .from("servicios")
        .insert({ ...fila, negocio_id: perfil.negocio_id })
        .select("id")
        .single();
  if (resultado.error) return { error: mensajeBase(resultado.error.code) };

  const servicioId = resultado.data.id;
  const { error } = await supabase.from("servicio_tamanos").upsert(
    tamanos.map((t) => ({ ...t, servicio_id: servicioId, negocio_id: perfil.negocio_id })),
    { onConflict: "servicio_id,tamano" },
  );
  if (error) return { error: mensajeBase(error.code) };

  revalidatePath("/panel/servicios");
  revalidatePath("/");
  return { ok: id ? "Cambios guardados. La web ya muestra el precio nuevo." : "Servicio creado." };
}

export async function guardarExtra(_: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const perfil = await requerirGerencia();
  const validado = esquemaExtra.safeParse({
    id: String(fd.get("id") ?? "") || undefined,
    nombre: fd.get("nombre"),
    precio: fd.get("precio"),
    minutos: fd.get("minutos") || "0",
    activo: fd.get("activo"),
  });
  if (!validado.success) return { error: primerError(validado.error) };
  const { id, ...datos } = validado.data;

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("extras").update(datos).eq("id", id)
    : await supabase.from("extras").insert({ ...datos, negocio_id: perfil.negocio_id });
  if (error) return { error: mensajeBase(error.code) };

  revalidatePath("/panel/servicios");
  revalidatePath("/");
  return { ok: id ? "Extra guardado." : "Extra creado." };
}
