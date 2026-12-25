import type { Metadata } from "next";
import { requerirGerencia } from "@/lib/auth/requerir-perfil";
import { esRol, NOMBRE_ROL } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { AccionesUsuario } from "./acciones-usuario";
import { FormularioInvitacion } from "./formulario-invitacion";

export const metadata: Metadata = { title: "Usuarios" };

export default async function UsuariosPage() {
  const perfil = await requerirGerencia();

  const supabase = await createClient();
  const { data: usuarios, error } = await supabase
    .from("perfiles")
    .select("id, nombre, correo, rol, activo")
    .order("activo", { ascending: false })
    .order("nombre");

  return (
    <main className="mx-auto grid w-full max-w-3xl gap-3 p-4 sm:p-6">
      <h1 className="font-titulos text-3xl leading-[1.02] font-medium tracking-[-0.03em]">
        Usuarios
      </h1>

      <section aria-labelledby="titulo-invitar" className="rounded-lg bg-card p-6">
        <h2 id="titulo-invitar" className="mb-1 font-titulos text-xl font-medium">
          Invitar a alguien
        </h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Recibirá un correo para crear su contraseña. Cada persona usa su propio usuario.
        </p>
        <FormularioInvitacion />
      </section>

      <section aria-labelledby="titulo-lista" className="rounded-lg bg-muted p-6">
        <h2 id="titulo-lista" className="mb-3 font-titulos text-xl font-medium">
          Equipo
        </h2>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            No pudimos cargar los usuarios.
          </p>
        ) : (
          <ul className="grid gap-3">
            {usuarios.map((u) => {
              const rol = esRol(u.rol) ? u.rol : "recepcion";
              return (
                <li
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-card p-4"
                >
                  <div className="min-w-0">
                    <p className="font-medium">
                      {u.nombre}
                      {u.id === perfil.id && " (tú)"}
                    </p>
                    <p className="text-sm break-all text-muted-foreground">{u.correo}</p>
                    <p className="text-sm">
                      {NOMBRE_ROL[rol]} · {u.activo ? "Activo" : "Desactivado"}
                    </p>
                  </div>
                  {u.id !== perfil.id && (
                    <AccionesUsuario id={u.id} nombre={u.nombre} rol={rol} activo={u.activo} />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
