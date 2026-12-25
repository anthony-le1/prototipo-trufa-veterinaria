import { Marco } from "@/components/panel/marco";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";

export default async function PanelPrivadoLayout({ children }: { children: React.ReactNode }) {
  const perfil = await requerirPerfil();
  const supabase = await createClient();
  // RLS devuelve solo el negocio de la sesión
  const { data: negocio } = await supabase.from("negocios").select("nombre").maybeSingle();

  return (
    <Marco negocio={negocio?.nombre ?? "Negocio"} usuario={perfil.nombre} rol={perfil.rol}>
      {children}
    </Marco>
  );
}
