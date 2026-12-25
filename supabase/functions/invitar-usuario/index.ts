// Edge Function (Deno). Único lugar donde se usa la clave service_role.
// Gerencia invita a una persona: se crea la cuenta, se envía el correo y se crea su perfil.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@4";

// Mismas reglas que src/lib/schemas/usuarios.ts
const esquema = z.object({
  nombre: z.string().trim().min(2).max(80),
  correo: z.string().trim().toLowerCase().pipe(z.email()),
  rol: z.enum(["recepcion", "peluquero", "veterinario", "gerencia"]),
});

const fallo = (estado: number, error: string) => Response.json({ error }, { status: estado });

Deno.serve(async (peticion) => {
  if (peticion.method !== "POST") return fallo(405, "Método no permitido.");

  const url = Deno.env.get("SUPABASE_URL")!;
  const sinSesion = { persistSession: false, autoRefreshToken: false };

  // Cliente con la sesión de quien pide: pasa por RLS y por mi_rol()
  const solicitante = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    auth: sinSesion,
    global: { headers: { Authorization: peticion.headers.get("Authorization") ?? "" } },
  });

  // mi_rol() solo devuelve gerencia si la cuenta está activa y pasó el segundo factor
  const { data: rol } = await solicitante.rpc("mi_rol");
  if (rol !== "gerencia") return fallo(403, "Solo gerencia puede invitar usuarios.");

  const validado = esquema.safeParse(await peticion.json().catch(() => null));
  if (!validado.success) return fallo(400, "Revisa el nombre, el correo y el rol.");
  const { nombre, correo, rol: rolNuevo } = validado.data;

  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: sinSesion,
  });

  const { data, error } = await admin.auth.admin.inviteUserByEmail(correo);
  if (error) {
    if (error.code === "email_exists") return fallo(409, "Ese correo ya tiene una cuenta.");
    // Solo el código: nunca el correo (regla 3)
    console.error("Invitación:", error.code ?? error.name);
    return fallo(502, "No pudimos enviar la invitación. Inténtalo en unos minutos.");
  }

  // Con la sesión de gerencia: la base fija el negocio y registra quién invitó
  const { error: errorPerfil } = await solicitante.rpc("crear_perfil_invitado", {
    p_usuario: data.user.id,
    p_nombre: nombre,
    p_rol: rolNuevo,
  });

  if (errorPerfil) {
    console.error("Perfil:", errorPerfil.code);
    // 23505 = el perfil ya existía: no se borra esa cuenta
    if (errorPerfil.code !== "23505") await admin.auth.admin.deleteUser(data.user.id);
    return fallo(500, "No pudimos crear el usuario. Inténtalo de nuevo.");
  }

  return Response.json({ ok: true });
});
