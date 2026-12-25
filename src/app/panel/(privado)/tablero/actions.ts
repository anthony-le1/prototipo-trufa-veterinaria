"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { mensajeCita } from "@/lib/citas";
import { ETAPAS } from "@/lib/visitas";
import { createClient } from "@/lib/supabase/server";

export async function recibirMascota(cita: string): Promise<{ error?: string }> {
  await requerirPerfil();
  if (!z.guid().safeParse(cita).success) return { error: "Datos inválidos." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("recibir_mascota", { p_cita: cita });
  if (error) return { error: mensajeCita(error) };
  revalidatePath("/panel/tablero");
  revalidatePath("/panel/agenda");
  return {};
}

const esquema = z.object({ visita: z.guid(), etapa: z.enum(ETAPAS) });

export async function avanzarVisita(datos: unknown): Promise<{ error?: string }> {
  await requerirPerfil();
  const v = esquema.safeParse(datos);
  if (!v.success) return { error: "Datos inválidos." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("avanzar_visita", {
    p_visita: v.data.visita,
    p_etapa: v.data.etapa,
  });
  if (error) return { error: mensajeCita(error) };

  // Envío inmediato; si falla, pg_cron lo reintenta en el próximo minuto
  if ((data as { aviso_nuevo?: boolean } | null)?.aviso_nuevo) {
    const { error: errorEnvio } = await supabase.functions.invoke("enviar-avisos", { body: {} });
    if (errorEnvio) console.error("enviar-avisos:", errorEnvio.name);
  }
  revalidatePath("/panel/tablero");
  revalidatePath("/panel/agenda");
  return {};
}
