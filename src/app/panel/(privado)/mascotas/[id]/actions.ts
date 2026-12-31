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
  cita_no_encontrada: "Esa cita no es una consulta tuya de esta mascota.",
  cita_cerrada: "Esa cita fue cancelada o no asistió.",
  cita_con_nota: "Esa cita ya tiene su nota.",
  consulta_no_encontrada: "No encontramos esa nota.",
  consulta_cerrada: "Pasaron más de 24 horas: la nota quedó cerrada. Agrega una nota nueva.",
  falta_motivo: "Escribe el motivo.",
  vacuna_no_encontrada: "No encontramos esa vacuna.",
  vacuna_anulada: "Esa vacuna ya estaba anulada.",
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

// Notas de consulta (E1): solo la veterinaria las escribe; la base lo vuelve a comprobar
const textoOpcional = (max: number) => z.string().trim().max(max, "El texto es muy largo.");
const camposNota = {
  motivo: z.string().trim().min(3, "Escribe el motivo de la consulta.").max(200),
  hallazgos: textoOpcional(2000),
  diagnostico: textoOpcional(500),
  tratamiento: textoOpcional(2000),
};

const esquemaConsulta = z.object({
  mascota: z.guid(),
  fecha,
  cita: z.union([z.guid(), z.literal("")]),
  ...camposNota,
});

export async function registrarConsulta(_: EstadoSalud, fd: FormData): Promise<EstadoSalud> {
  await requerirPerfil();
  const v = esquemaConsulta.safeParse(Object.fromEntries(fd));
  if (!v.success) return { error: v.error.issues[0]?.message };
  const supabase = await createClient();
  const { error } = await supabase.rpc("registrar_consulta", {
    p_mascota: v.data.mascota,
    p_fecha: v.data.fecha,
    p_motivo: v.data.motivo,
    p_hallazgos: v.data.hallazgos,
    p_diagnostico: v.data.diagnostico,
    p_tratamiento: v.data.tratamiento,
    p_cita: v.data.cita || undefined,
  });
  if (error) return { error: mensaje(error) };
  revalidatePath(`/panel/mascotas/${v.data.mascota}`);
  return { ok: "Nota de consulta guardada.", en: Date.now() };
}

const esquemaEditar = z.object({ mascota: z.guid(), consulta: z.guid(), ...camposNota });

export async function editarConsulta(_: EstadoSalud, fd: FormData): Promise<EstadoSalud> {
  await requerirPerfil();
  const v = esquemaEditar.safeParse(Object.fromEntries(fd));
  if (!v.success) return { error: v.error.issues[0]?.message };
  const supabase = await createClient();
  const { error } = await supabase.rpc("editar_consulta", {
    p_consulta: v.data.consulta,
    p_motivo: v.data.motivo,
    p_hallazgos: v.data.hallazgos,
    p_diagnostico: v.data.diagnostico,
    p_tratamiento: v.data.tratamiento,
  });
  if (error) return { error: mensaje(error) };
  revalidatePath(`/panel/mascotas/${v.data.mascota}`);
  return { ok: "Nota corregida." };
}

const esquemaAnular = z.object({
  mascota: z.guid(),
  vacuna: z.guid(),
  motivo: z.string().trim().min(3, "Escribe por qué se anula.").max(200),
});

// Una vacuna mal cargada no se borra: queda anulada con su motivo
export async function anularVacuna(_: EstadoSalud, fd: FormData): Promise<EstadoSalud> {
  await requerirPerfil();
  const v = esquemaAnular.safeParse(Object.fromEntries(fd));
  if (!v.success) return { error: v.error.issues[0]?.message };
  const supabase = await createClient();
  const { error } = await supabase.rpc("anular_vacuna", {
    p_vacuna: v.data.vacuna,
    p_motivo: v.data.motivo,
  });
  if (error) return { error: mensaje(error) };
  revalidatePath(`/panel/mascotas/${v.data.mascota}`);
  return { ok: "Vacuna anulada." };
}
