// Edge Function (Deno). Webhook de WhatsApp Cloud API: verifica la firma de Meta, entrega cada
// mensaje al agente (recibir_whatsapp) y dispara el envío de la respuesta.
// Sin verify_jwt: Meta no manda un JWT de Supabase; la firma HMAC hace ese trabajo.
import { createClient } from "npm:@supabase/supabase-js@2";

const sinSesion = { persistSession: false, autoRefreshToken: false };
const codificador = new TextEncoder();

async function firmaValida(cuerpo: string, firma: string | null, secreto: string) {
  if (!firma?.startsWith("sha256=")) return false;
  const clave = await crypto.subtle.importKey(
    "raw",
    codificador.encode(secreto),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const calculada = new Uint8Array(
    await crypto.subtle.sign("HMAC", clave, codificador.encode(cuerpo)),
  );
  const esperada = Array.from(calculada, (b) => b.toString(16).padStart(2, "0")).join("");
  const recibida = firma.slice(7);
  // Comparación en tiempo constante
  if (recibida.length !== esperada.length) return false;
  let diferencia = 0;
  for (let i = 0; i < esperada.length; i++)
    diferencia |= esperada.charCodeAt(i) ^ recibida.charCodeAt(i);
  return diferencia === 0;
}

type Mensaje = { from?: string; id?: string; type?: string; text?: { body?: string } };

Deno.serve(async (peticion) => {
  const url = new URL(peticion.url);

  // Verificación inicial que hace Meta al registrar el webhook
  if (peticion.method === "GET") {
    const verificacion = Deno.env.get("WHATSAPP_VERIFY_TOKEN");
    if (
      verificacion &&
      url.searchParams.get("hub.mode") === "subscribe" &&
      url.searchParams.get("hub.verify_token") === verificacion
    ) {
      return new Response(url.searchParams.get("hub.challenge") ?? "", { status: 200 });
    }
    return new Response("Sin permiso.", { status: 403 });
  }
  if (peticion.method !== "POST") return new Response("Método no permitido.", { status: 405 });

  const secretoApp = Deno.env.get("WHATSAPP_APP_SECRET");
  const slug = Deno.env.get("NEGOCIO_SLUG");
  if (!secretoApp || !slug) return new Response("WhatsApp no está configurado.", { status: 503 });

  const cuerpo = await peticion.text();
  if (!(await firmaValida(cuerpo, peticion.headers.get("X-Hub-Signature-256"), secretoApp))) {
    return new Response("Firma inválida.", { status: 401 });
  }

  let mensajes: Mensaje[] = [];
  try {
    const datos = JSON.parse(cuerpo);
    mensajes = (datos.entry ?? []).flatMap(
      (e: { changes?: { value?: { messages?: Mensaje[] } }[] }) =>
        (e.changes ?? []).flatMap((c) => c.value?.messages ?? []),
    );
  } catch {
    return new Response("Cuerpo inválido.", { status: 400 });
  }

  const urlSupabase = Deno.env.get("SUPABASE_URL")!;
  const claveServicio = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(urlSupabase, claveServicio, { auth: sinSesion });

  let respuestas = 0;
  for (const m of mensajes) {
    if (!m.from || !m.id) continue;
    // Fotos, audios o ubicaciones: el agente responde con el menú y una persona los ve en la bandeja
    const texto = m.type === "text" ? (m.text?.body ?? "") : "[mensaje sin texto]";
    const { data, error } = await admin.rpc("recibir_whatsapp", {
      p_slug: slug,
      p_celular: m.from,
      p_texto: texto,
      p_wa_id: m.id,
    });
    // Solo códigos e ids: nunca el celular ni el texto (regla 3)
    if (error) console.error("recibir_whatsapp:", error.code, m.id);
    else if ((data as { respuesta?: string | null })?.respuesta) respuestas++;
  }

  // Respuesta inmediata; si falla, pg_cron la envía en el próximo minuto
  if (respuestas > 0) {
    await fetch(`${urlSupabase}/functions/v1/enviar-avisos`, {
      method: "POST",
      headers: { Authorization: `Bearer ${claveServicio}`, "Content-Type": "application/json" },
      body: "{}",
    }).catch(() => console.error("enviar-avisos: sin respuesta"));
  }
  // Meta reintenta si no recibe 200; los duplicados se descartan por wa_id
  return Response.json({ recibidos: mensajes.length });
});
