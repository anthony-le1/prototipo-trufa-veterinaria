import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { fechaLarga, hoyEnEcuador, textoFranja } from "@/lib/horario";
import { createClient } from "@/lib/supabase/server";
import { quitarExcepcion } from "./actions";
import { FormularioExcepcion } from "./formulario-excepcion";
import { FormularioSemana } from "./formulario-semana";

export const metadata: Metadata = { title: "Horario" };

export default async function HorarioPage() {
  const perfil = await requerirPerfil();
  const editable = perfil.rol === "gerencia";
  const supabase = await createClient();

  const [{ data: semana }, { data: excepciones }] = await Promise.all([
    supabase.from("horario_atencion").select("dia_semana, cerrado, abre, cierra"),
    supabase
      .from("excepciones_horario")
      .select("id, fecha, cerrado, abre, cierra, motivo")
      .eq("activo", true)
      .gte("fecha", hoyEnEcuador())
      .order("fecha"),
  ]);

  return (
    <main className="mx-auto grid w-full max-w-4xl gap-3 p-4 sm:p-6">
      <div>
        <h1 className="font-titulos text-3xl leading-[1.02] font-medium tracking-[-0.03em]">
          Horario de atención
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {editable
            ? "La web muestra este horario. Las reservas (S3) solo se ofrecerán dentro de él."
            : "Solo gerencia puede cambiar el horario."}
        </p>
      </div>

      <section aria-label="Semana" className="rounded-lg bg-card p-6">
        <FormularioSemana semana={semana ?? []} editable={editable} />
      </section>

      <section aria-labelledby="titulo-especiales" className="grid gap-4 rounded-lg bg-muted p-6">
        <h2 id="titulo-especiales" className="font-titulos text-xl font-medium">
          Feriados y días especiales
        </h2>
        {(excepciones ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay días especiales próximos.</p>
        ) : (
          <ul className="grid gap-2">
            {(excepciones ?? []).map((x) => (
              <li
                key={x.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-card px-4 py-2"
              >
                <span>
                  <span className="inline-block font-medium first-letter:uppercase">
                    {fechaLarga(x.fecha)}
                  </span>
                  {" · "}
                  {x.motivo} · {textoFranja(x)}
                </span>
                {editable && (
                  <form action={quitarExcepcion.bind(null, x.id)}>
                    <Button type="submit" variant="ghost">
                      Quitar
                    </Button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
        {editable && <FormularioExcepcion />}
      </section>
    </main>
  );
}
