"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";

// en: momento de la respuesta, para saber si el enlace mostrado ya fue revocado después
export type EstadoSalud = { ok?: string; error?: string; enlace?: string; en?: number } | null;

const MENSAJES: Record<string, string> = {
  sin_permiso: "Tu rol no permite hacer esto.",
  mascota_no_encontrada: "No encontramos esa mascota.",
  fecha_futura: "La fecha no puede ser futura.",
  plazo_invalido: "El plazo debe ser de 1 a 730 días.",
};
const mensaje = (e: { code?: string; message?: string }) =>
  (e.message && MENSAJES[e.message]) ??
  (e.code === "23514"
    ? "Revisa los datos: hay un valor fuera de rango."
    : "No pudimos guardar. Inténtalo de nuevo.");

const fecha = z.iso.date({ error: "Escribe una fecha válida." });

const esquemaVacuna = z
  .object({
    mascota: z.guid(),
    tipo: z.enum(["vacuna", "desparasitacion"]),
    nombre: z.string().trim().min(2, "Escribe el nombre de la vacuna.").max(60),
    aplicada: fecha,
    proxima: z.union([fecha, z.literal("")]),
    lote: z.string().trim().max(40),
  })
  .refine((v) => !v.proxima || v.proxima > v.aplicada, {
    message: "La próxima dosis va después de la aplicada.",
  });

export async function registrarVacuna(_: EstadoSalud, fd: FormData): Promise<EstadoSalud> {
  await requerirPerfil();
  const v = esquemaVacuna.safeParse(Object.fromEntries(fd));
  if (!v.success) return { error: v.error.issues[0]?.message };
  const supabase = await createClient();
  const { error } = await supabase.rpc("registrar_vacuna", {
    p_mascota: v.data.mascota,
    p_tipo: v.data.tipo,
    p_nombre: v.data.nombre,
    p_aplicada: v.data.aplicada,
    p_proxima: v.data.proxima || undefined,
    p_lote: v.data.lote,
  });
  if (error) return { error: mensaje(error) };
  revalidatePath(`/panel/mascotas/${v.data.mascota}`);
  return { ok: "Vacuna registrada." };
}

const esquemaPeso = z.object({
  mascota: z.guid(),
  kg: z.coerce.number({ error: "Escribe el peso." }).gt(0, "El peso debe ser mayor a 0.").lt(150),
  fecha,
});

export async function registrarPeso(_: EstadoSalud, fd: FormData): Promise<EstadoSalud> {
  await requerirPerfil();
  const v = esquemaPeso.safeParse(Object.fromEntries(fd));
  if (!v.success) return { error: v.error.issues[0]?.message };
  const supabase = await createClient();
  const { error } = await supabase.rpc("registrar_peso", {
    p_mascota: v.data.mascota,
    p_kg: v.data.kg,
    p_fecha: v.data.fecha,
  });
  if (error) return { error: mensaje(error) };
  revalidatePath(`/panel/mascotas/${v.data.mascota}`);
  return { ok: "Peso registrado." };
}

// El token se muestra una sola vez: la base solo guarda su hash
export async function crearEnlaceCarnet(_: EstadoSalud, fd: FormData): Promise<EstadoSalud> {
  await requerirPerfil();
  const mascota = z.guid().safeParse(fd.get("mascota"));
  if (!mascota.success) return { error: "Datos inválidos." };
  const supabase = await createClient();
  const { data: token, error } = await supabase.rpc("crear_enlace_carnet", {
    p_mascota: mascota.data,
    p_dias: 365,
  });
  if (error || !token) return { error: mensaje(error ?? {}) };
  // Next ya comprobó que la acción viene de este mismo origen
  const origen = (await headers()).get("origin") ?? "";
  revalidatePath(`/panel/mascotas/${mascota.data}`);
  return {
    ok: "Enlace creado. Cópialo ahora: no se vuelve a mostrar.",
    enlace: `${origen}/carnet/${token}`,
    en: Date.now(),
  };
}

export async function revocarEnlacesCarnet(_: EstadoSalud, fd: FormData): Promise<EstadoSalud> {
  await requerirPerfil();
  const mascota = z.guid().safeParse(fd.get("mascota"));
  if (!mascota.success) return { error: "Datos inválidos." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("revocar_enlaces_carnet", { p_mascota: mascota.data });
  if (error) return { error: mensaje(error) };
  revalidatePath(`/panel/mascotas/${mascota.data}`);
  return {
    ok: data ? "Enlace revocado: ya no abre." : "No había enlaces activos.",
    en: Date.now(),
  };
}
