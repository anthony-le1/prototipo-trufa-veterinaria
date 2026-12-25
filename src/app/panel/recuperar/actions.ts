"use server";

import { secretoServidor } from "@/lib/auth/secreto-servidor";
import { esquemaRecuperacion, type DatosRecuperacion } from "@/lib/schemas/recuperacion";
import { createClient } from "@/lib/supabase/server";

type Resultado = { enviado: true } | { error: string };

export async function solicitarRecuperacion(datos: DatosRecuperacion): Promise<Resultado> {
  const validado = esquemaRecuperacion.safeParse(datos);
  if (!validado.success) return { error: "Revisa el correo." };

  const correo = validado.data.correo.toLowerCase();
  const supabase = await createClient();

  const cuota = { p_correo: correo, p_secreto: secretoServidor() };
  const consulta = await supabase.rpc("permitir_recuperacion", { ...cuota, p_contar: false });
  if (consulta.error) {
    console.error("Límite de recuperación sin configurar:", consulta.error.code);
    return { error: "No pudimos enviar el enlace. Intenta de nuevo en unos minutos." };
  }
  if (!consulta.data) {
    return { error: "Ya se pidieron varios enlaces para este correo. Espera una hora." };
  }

  const { error } = await supabase.auth.resetPasswordForEmail(correo, {
    captchaToken: validado.data.tokenCaptcha,
  });

  if (error?.code === "captcha_failed") {
    return { error: "No pudimos verificar que eres una persona. Inténtalo de nuevo." };
  }
  // Se cuenta solo lo que pasó el CAPTCHA
  await supabase.rpc("permitir_recuperacion", { ...cuota, p_contar: true });
  // La respuesta es la misma exista o no la cuenta; los fallos quedan en el log del servidor
  if (error) console.error("Recuperación de contraseña:", error.code ?? error.name);

  return { enviado: true };
}
