"use server";

import { revalidatePath } from "next/cache";
import { requerirGerencia } from "@/lib/auth/requerir-perfil";
import { esquemaExcepcion, esquemaSemana } from "@/lib/schemas/horario";
import { createClient } from "@/lib/supabase/server";

export type EstadoFormulario = { ok?: string; error?: string } | null;

const hora = (v: FormDataEntryValue | null) => (v ? String(v) : null);

export async function guardarSemana(_: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const perfil = await requerirGerencia();
  const semana = Array.from({ length: 7 }, (_, i) => {
    const d = i + 1;
    const cerrado = fd.get(`cerrado_${d}`) === "on";
    return {
      dia_semana: d,
      cerrado,
      abre: cerrado ? null : hora(fd.get(`abre_${d}`)),
      cierra: cerrado ? null : hora(fd.get(`cierra_${d}`)),
    };
  });
  const validado = esquemaSemana.safeParse(semana);
  if (!validado.success) {
    const fallo = validado.error.issues[0];
    const dia = typeof fallo?.path[0] === "number" ? `Día ${fallo.path[0] + 1}: ` : "";
    return { error: dia + (fallo?.message ?? "Revisa el horario.") };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("horario_atencion")
    .upsert(validado.data.map((d) => ({ ...d, negocio_id: perfil.negocio_id })));
  if (error) return { error: "No pudimos guardar el horario. Inténtalo de nuevo." };

  revalidatePath("/panel/horario");
  revalidatePath("/");
  return { ok: "Horario guardado. La web ya lo muestra." };
}

export async function guardarExcepcion(
  _: EstadoFormulario,
  fd: FormData,
): Promise<EstadoFormulario> {
  const perfil = await requerirGerencia();
  const cerrado = fd.get("cerrado") === "on";
  const validado = esquemaExcepcion.safeParse({
    fecha: fd.get("fecha"),
    motivo: fd.get("motivo"),
    cerrado,
    abre: cerrado ? null : hora(fd.get("abre")),
    cierra: cerrado ? null : hora(fd.get("cierra")),
  });
  if (!validado.success) return { error: validado.error.issues[0]?.message ?? "Revisa los datos." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("excepciones_horario")
    .upsert(
      { ...validado.data, activo: true, negocio_id: perfil.negocio_id },
      { onConflict: "negocio_id,fecha" },
    );
  if (error) return { error: "No pudimos guardar el día especial. Inténtalo de nuevo." };

  revalidatePath("/panel/horario");
  revalidatePath("/");
  return { ok: "Día especial guardado." };
}

// Quitar un feriado = desactivarlo (no se borra, queda en la auditoría)
export async function quitarExcepcion(id: string) {
  await requerirGerencia();
  const supabase = await createClient();
  await supabase.from("excepciones_horario").update({ activo: false }).eq("id", id);
  revalidatePath("/panel/horario");
  revalidatePath("/");
}
