import { Marco } from "@/components/panel/marco";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";

export default async function PanelPrivadoLayout({ children }: { children: React.ReactNode }) {
  const perfil = await requerirPerfil();
  const supabase = await createClient();
  // RLS devuelve solo el negocio de la sesión
  const [{ data: negocio }, { count: emergencias }] = await Promise.all([
    supabase.from("negocios").select("nombre").maybeSingle(),
    // RLS: el peluquero no ve conversaciones, así que para él siempre es 0
    supabase
      .from("conversaciones")
      .select("id", { count: "exact", head: true })
      .eq("estado", "emergencia"),
  ]);

  return (
    <Marco
      negocio={negocio?.nombre ?? "Negocio"}
      usuario={perfil.nombre}
      rol={perfil.rol}
      emergencias={emergencias ?? 0}
    >
      {children}
    </Marco>
  );
}
