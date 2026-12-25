// Edge Function (Deno). Toma los avisos pendientes y los envía una sola vez.
// La llaman pg_cron cada minuto (con la clave de servicio) y el panel justo después de marcar
// «lista» (con la sesión de quien atiende). Sin credenciales de WhatsApp, el envío es simulado.
import { createClient } from "npm:@supabase/supabase-js@2";

type Aviso = {
  id: string;
  canal: string;
  destinatario: string;
  tipo: string;
  datos: Record<string, string | undefined>;
  intentos: number;
};

const sinSesion = { persistSession: false, autoRefreshToken: false };

// Plantillas aprobadas por Meta para escribir primero; «respuesta» va dentro de las 24 horas
// del último mensaje del cliente y puede ser texto libre. La IA está apagada (regla 7).
const PLANTILLAS: Record<string, { nombre: string; campos: string[] }> = {
  lista: { nombre: "mascota_lista", campos: ["nombre", "mascota"] },
  vacuna: { nombre: "recordatorio_vacuna", campos: ["nombre", "mascota", "vacuna", "fecha"] },
  cita: { nombre: "recordatorio_cita", campos: ["nombre", "mascota", "servicio", "hora"] },
  emergencia: { nombre: "emergencia_guardia", campos: ["negocio"] },
};

function mensajeDe(aviso: Aviso) {
  if (aviso.tipo === "respuesta") {
    return { type: "text", text: { body: aviso.datos.texto ?? "", preview_url: true } };
  }
  const p = PLANTILLAS[aviso.tipo];
  if (!p) throw new Error("tipo_desconocido");
  return {
    type: "template",
    template: {
      name: Deno.env.get(`WHATSAPP_PLANTILLA_${aviso.tipo.toUpperCase()}`) ?? p.nombre,
      language: { code: "es" },
      components: [
        {
          type: "body",
          parameters: p.campos.map((c) => ({ type: "text", text: aviso.datos[c] ?? "" })),
        },
      ],
    },
  };
}

async function enviarWhatsApp(aviso: Aviso): Promise<"enviado" | "simulado"> {
  const token = Deno.env.get("WHATSAPP_TOKEN");
  const telefono = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID");
  const cuerpo = mensajeDe(aviso);
  if (!token || !telefono) return "simulado";

  const respuesta = await fetch(`https://graph.facebook.com/v21.0/${telefono}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: aviso.destinatario, ...cuerpo }),
  });
  if (!respuesta.ok) throw new Error(`whatsapp_${respuesta.status}`);
  return "enviado";
}

Deno.serve(async (peticion) => {
  if (peticion.method !== "POST")
    return Response.json({ error: "Método no permitido." }, { status: 405 });

  const url = Deno.env.get("SUPABASE_URL")!;
  const claveServicio = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const autorizacion = peticion.headers.get("Authorization") ?? "";

  // Pasa pg_cron (clave de servicio) o alguien del equipo con sesión válida
  if (autorizacion !== `Bearer ${claveServicio}`) {
    const solicitante = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      auth: sinSesion,
      global: { headers: { Authorization: autorizacion } },
    });
    const { data: rol } = await solicitante.rpc("mi_rol");
    if (!rol) return Response.json({ error: "Sin permiso." }, { status: 403 });
  }

  const admin = createClient(url, claveServicio, { auth: sinSesion });
  const { data, error } = await admin.rpc("tomar_avisos", { p_limite: 10 });
  if (error) {
    console.error("tomar_avisos:", error.code);
    return Response.json({ error: "No pudimos leer los avisos." }, { status: 500 });
  }

  const resultado = { enviados: 0, simulados: 0, fallidos: 0 };
  for (const aviso of (data ?? []) as Aviso[]) {
    try {
      const estado = aviso.canal === "whatsapp" ? await enviarWhatsApp(aviso) : "simulado";
      await admin.rpc("marcar_aviso", { p_aviso: aviso.id, p_estado: estado });
      if (estado === "enviado") resultado.enviados++;
      else resultado.simulados++;
    } catch (e) {
      // Solo el id y el código: nunca el celular ni el texto (regla 3)
      const codigo = e instanceof Error ? e.message.slice(0, 40) : "error";
      console.error("Aviso", aviso.id, codigo);
      await admin.rpc("marcar_aviso", {
        p_aviso: aviso.id,
        p_estado: aviso.intentos >= 5 ? "fallido" : "pendiente",
        p_error: codigo,
      });
      resultado.fallidos++;
    }
  }
  return Response.json(resultado);
});
