"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";

export type EstadoMensaje = { ok?: string; error?: string } | null;

const MENSAJES: Record<string, string> = {
  sin_permiso: "Tu rol no permite hacer esto.",
  conversacion_no_encontrada: "No encontramos esa conversación.",
  fuera_de_ventana:
    "Pasaron más de 24 horas desde su último mensaje: WhatsApp solo deja escribir con una plantilla.",
  texto_vacio: "Escribe un mensaje.",
  celular_no_ficticio: "El simulador solo acepta números ficticios 099 000 0xxx.",
};
const mensaje = (e: { message?: string }) =>
  (e.message && MENSAJES[e.message]) ?? "No pudimos completar la acción. Inténtalo de nuevo.";

// Envía lo que quedó en cola sin esperar al minuto de pg_cron
async function enviarAhora(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { error } = await supabase.functions.invoke("enviar-avisos", { body: {} });
  if (error) console.error("enviar-avisos:", error.name);
}

const esquemaRespuesta = z.object({
  conversacion: z.guid(),
  texto: z.string().trim().min(1, "Escribe un mensaje.").max(1500),
});

export async function responder(_: EstadoMensaje, fd: FormData): Promise<EstadoMensaje> {
  await requerirPerfil();
  const v = esquemaRespuesta.safeParse(Object.fromEntries(fd));
  if (!v.success) return { error: v.error.issues[0]?.message };
  const supabase = await createClient();
  const { error } = await supabase.rpc("responder_conversacion", {
    p_conv: v.data.conversacion,
    p_texto: v.data.texto,
  });
  if (error) return { error: mensaje(error) };
  await enviarAhora(supabase);
  revalidatePath("/panel/conversaciones");
  return { ok: "Enviado." };
}

export async function cambiarConversacion(
  conversacion: string,
  accion: "tomar" | "cerrar",
): Promise<{ error?: string }> {
  await requerirPerfil();
  if (!z.guid().safeParse(conversacion).success) return { error: "Datos inválidos." };
  const supabase = await createClient();
  const { error } = await supabase.rpc(
    accion === "tomar" ? "tomar_conversacion" : "cerrar_conversacion",
    { p_conv: conversacion },
  );
  if (error) return { error: mensaje(error) };
  revalidatePath("/panel", "layout");
  return {};
}

const esquemaPrueba = z.object({
  celular: z.string().regex(/^593990000[0-9]{3}$/, "Elige un número ficticio."),
  texto: z.string().trim().min(1, "Escribe un mensaje.").max(1500),
});

// Simulador: el mensaje entra por el mismo camino que uno real de WhatsApp
export async function probarAgente(_: EstadoMensaje, fd: FormData): Promise<EstadoMensaje> {
  await requerirPerfil();
  const v = esquemaPrueba.safeParse(Object.fromEntries(fd));
  if (!v.success) return { error: v.error.issues[0]?.message };
  const supabase = await createClient();
  const { error } = await supabase.rpc("probar_agente", {
    p_celular: v.data.celular,
    p_texto: v.data.texto,
  });
  if (error) return { error: mensaje(error) };
  await enviarAhora(supabase);
  revalidatePath("/panel", "layout");
  return { ok: "Mensaje recibido por el agente." };
}
