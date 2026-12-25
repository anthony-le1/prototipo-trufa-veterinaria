import { cookies } from "next/headers";
import { COOKIE_ACTIVIDAD } from "@/lib/auth/inactividad";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  (await cookies()).delete({ name: COOKIE_ACTIVIDAD, path: "/panel" });
  // Redirección relativa: queda en el mismo origen que el formulario (CSP form-action 'self')
  return new Response(null, { status: 303, headers: { Location: "/panel/acceso" } });
}
