"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { mensajeCita } from "@/lib/citas";
import { TAMANOS } from "@/lib/precios";
import { createClient } from "@/lib/supabase/server";

const esquemaEstado = z.object({
  cita: z.guid(),
  estado: z.enum(["confirmada", "cancelada", "no_asistio", "atendida"]),
  motivo: z.string().trim().max(200).optional(),
});

// La base decide quién puede hacer cada cambio (cambiar_estado_cita); aquí solo se valida la forma
export async function cambiarEstado(datos: unknown): Promise<{ error?: string }> {
  await requerirPerfil();
  const v = esquemaEstado.safeParse(datos);
  if (!v.success) return { error: "Datos inválidos." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("cambiar_estado_cita", {
    p_cita: v.data.cita,
    p_estado: v.data.estado,
    p_motivo: v.data.motivo ?? undefined,
  });
  if (error) return { error: mensajeCita(error) };
  revalidatePath("/panel/agenda");
  revalidatePath("/panel");
  return {};
}

const esquemaBusqueda = z.object({
  mascota: z.guid(),
  servicio: z.guid(),
  nudos: z.boolean(),
  extras: z.array(z.guid()).max(10),
  fecha: z.iso.date(),
  profesional: z.guid().optional(),
});

export type Hueco = { inicio: string; profesional_id: string; profesional: string };

export async function buscarHuecos(
  datos: unknown,
): Promise<{ huecos: Hueco[]; total: number; minutos: number } | { error: string }> {
  await requerirPerfil();
  const v = esquemaBusqueda.safeParse(datos);
  if (!v.success) return { error: "Elige mascota, servicio y fecha." };
  const d = v.data;
  const supabase = await createClient();

  const { data: mascota } = await supabase
    .from("mascotas")
    .select("tamano")
    .eq("id", d.mascota)
    .maybeSingle();
  const tamano = TAMANOS.find((t) => t === mascota?.tamano);
  if (!tamano) return { error: "No encontramos esa mascota." };

  const { data, error } = await supabase.rpc("turnos_disponibles_panel", {
    p_servicio: d.servicio,
    p_tamano: tamano,
    p_nudos: d.nudos,
    p_extras: d.extras,
    p_fecha: d.fecha,
    p_profesional: d.profesional,
  });
  if (error) return { error: mensajeCita(error) };
  const filas = data ?? [];
  return {
    huecos: filas.map((f) => ({
      inicio: f.inicio,
      profesional_id: f.profesional_id,
      profesional: f.profesional,
    })),
    total: Number(filas[0]?.total ?? 0),
    minutos: filas[0]?.minutos ?? 0,
  };
}

const esquemaReserva = esquemaBusqueda.extend({
  inicio: z.iso.datetime({ offset: true }),
  profesional: z.guid(),
  notas: z.string().trim().max(300),
});

export async function reservarDesdePanel(datos: unknown): Promise<{ error?: string }> {
  await requerirPerfil();
  const v = esquemaReserva.safeParse(datos);
  if (!v.success) return { error: "Elige un horario." };
  const d = v.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("reservar_turno_panel", {
    p_mascota: d.mascota,
    p_servicio: d.servicio,
    p_nudos: d.nudos,
    p_extras: d.extras,
    p_inicio: d.inicio,
    p_profesional: d.profesional,
    p_notas: d.notas || undefined,
  });
  if (error) return { error: mensajeCita(error) };
  revalidatePath("/panel/agenda");
  revalidatePath("/panel");
  return {};
}
