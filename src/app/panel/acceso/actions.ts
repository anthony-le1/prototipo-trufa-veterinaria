"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_ACTIVIDAD, opcionesCookieActividad } from "@/lib/auth/inactividad";
import { secretoServidor } from "@/lib/auth/secreto-servidor";
import { ipDelVisitante } from "@/lib/ip";
import { esquemaAcceso, type DatosAcceso } from "@/lib/schemas/acceso";
import { createClient } from "@/lib/supabase/server";

function mensajeBloqueo(hasta: string) {
  const minutos = Math.max(1, Math.ceil((new Date(hasta).getTime() - Date.now()) / 60000));
  return `Demasiados intentos fallidos. Intenta de nuevo en ${minutos} ${minutos === 1 ? "minuto" : "minutos"}.`;
}

export async function iniciarSesion(datos: DatosAcceso): Promise<{ error: string }> {
  const validado = esquemaAcceso.safeParse(datos);
  if (!validado.success) return { error: "Revisa el correo y la contraseña." };

  const correo = validado.data.correo.toLowerCase();
  const secreto = secretoServidor();
  const supabase = await createClient();

  const { data: bloqueadoHasta, error: sinSecreto } = await supabase.rpc("login_bloqueado", {
    p_correo: correo,
    p_secreto: secreto,
  });
  // Sin el secreto no hay bloqueo de intentos: mejor no dejar entrar que entrar sin protección
  if (sinSecreto) {
    console.error("Bloqueo de intentos sin configurar:", sinSecreto.code);
    return { error: "No pudimos iniciar sesión. Intenta de nuevo en unos minutos." };
  }
  if (bloqueadoHasta) return { error: mensajeBloqueo(bloqueadoHasta) };

  const limite = { p_ip: await ipDelVisitante(), p_secreto: secreto };
  const { data: conCupo } = await supabase.rpc("permitir_ingreso", { ...limite, p_contar: false });
  if (conCupo === false) {
    return { error: "Demasiados intentos desde tu conexión. Intenta de nuevo en 15 minutos." };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: correo,
    password: validado.data.contrasena,
    options: { captchaToken: validado.data.tokenCaptcha },
  });

  if (error) {
    if (error.code === "captcha_failed") {
      return { error: "No pudimos verificar que eres una persona. Inténtalo de nuevo." };
    }
    // Solo las credenciales incorrectas cuentan como intento; un fallo de red o un límite no
    if (error.code !== "invalid_credentials") {
      return { error: "No pudimos iniciar sesión. Intenta de nuevo en unos minutos." };
    }
    await supabase.rpc("permitir_ingreso", { ...limite, p_contar: true });
    const { data: bloqueo } = await supabase.rpc("registrar_intento_login_fallido", {
      p_correo: correo,
      p_secreto: secreto,
    });
    // Mensaje único: no revela si el correo existe
    return { error: bloqueo ? mensajeBloqueo(bloqueo) : "Correo o contraseña incorrectos." };
  }

  await supabase.rpc("limpiar_intentos_login");
  // Reinicia el reloj de inactividad: evita que una cookie vieja cierre la sesión recién abierta
  (await cookies()).set(COOKIE_ACTIVIDAD, String(Date.now()), opcionesCookieActividad);
  redirect("/panel");
}
