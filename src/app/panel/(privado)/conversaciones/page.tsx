import { Siren } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Refrescar } from "@/components/panel/refrescar";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { mostrarCelular } from "@/lib/celular";
import { horaLocal } from "@/lib/horario";
import { createClient } from "@/lib/supabase/server";
import { BotonesConversacion, FormularioRespuesta } from "./controles";
import { Hilo } from "./hilo";

export const metadata: Metadata = { title: "Mensajes" };

const ESTADO: Record<string, { texto: string; clase: string }> = {
  emergencia: { texto: "Emergencia", clase: "bg-destructive text-white" },
  humano: { texto: "Con una persona", clase: "bg-marca-crema" },
  bot: { texto: "Asistente", clase: "bg-muted" },
};
const PRIORIDAD: Record<string, number> = { emergencia: 0, humano: 1, bot: 2 };

export default async function ConversacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>;
}) {
  const perfil = await requerirPerfil();
  const { c } = await searchParams;
  const supabase = await createClient();

  // RLS: el peluquero recibe una lista vacía
  const { data: lista } = await supabase
    .from("conversaciones")
    .select(
      "id, celular, estado, asignada_a, actualizado_en, ultimo_entrante_en, duenos (nombre), perfiles (nombre)",
    )
    .order("actualizado_en", { ascending: false })
    .limit(50);
  const conversaciones = [...(lista ?? [])].sort(
    (a, b) => PRIORIDAD[a.estado] - PRIORIDAD[b.estado],
  );
  const elegida = conversaciones.find((x) => x.id === c) ?? conversaciones[0];
  const { data: mensajes } = elegida
    ? await supabase
        .from("mensajes_whatsapp")
        .select("id, autor, texto, creado_en")
        .eq("conversacion_id", elegida.id)
        .order("creado_en")
        .limit(200)
    : { data: [] };
  const prueba = perfil.rol === "recepcion" || perfil.rol === "gerencia";

  return (
    <main className="mx-auto grid w-full max-w-6xl gap-4 p-4 sm:p-6">
      <Refrescar segundos={5} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-titulos text-3xl leading-[1.02] font-medium tracking-[-0.03em]">
            Mensajes
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            WhatsApp con asistente de menú (sin IA). Las emergencias van primero.
          </p>
        </div>
        {prueba && (
          <Link
            href="/panel/conversaciones/probar"
            className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/80"
          >
            Probar el asistente
          </Link>
        )}
      </div>

      {conversaciones.length === 0 ? (
        <p className="rounded-lg bg-muted p-6 text-sm">Todavía no hay conversaciones.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-[320px_1fr]">
          <nav aria-label="Conversaciones" className="grid content-start gap-2">
            {conversaciones.map((x) => (
              <Link
                key={x.id}
                href={`/panel/conversaciones?c=${x.id}`}
                aria-current={x.id === elegida?.id ? "true" : undefined}
                className={`grid gap-1 rounded-lg p-3 ${x.id === elegida?.id ? "bg-secondary" : "bg-card hover:bg-muted"}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold">
                    {x.duenos?.nombre ?? mostrarCelular(x.celular)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {horaLocal(x.actualizado_en)}
                  </span>
                </span>
                <span className="flex items-center gap-2 text-xs">
                  <span
                    className={`rounded-full px-2 py-0.5 font-semibold ${ESTADO[x.estado].clase}`}
                  >
                    {ESTADO[x.estado].texto}
                  </span>
                  {x.perfiles && <span className="text-muted-foreground">{x.perfiles.nombre}</span>}
                </span>
              </Link>
            ))}
          </nav>

          {elegida && (
            <section
              aria-labelledby="t-hilo"
              className="grid content-start gap-4 rounded-lg bg-muted p-4 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 id="t-hilo" className="font-titulos text-xl font-medium">
                    {elegida.duenos?.nombre ?? "Número sin registrar"}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {mostrarCelular(elegida.celular)}
                    {elegida.perfiles && ` · Atiende: ${elegida.perfiles.nombre}`}
                  </p>
                </div>
                <BotonesConversacion
                  conversacion={elegida.id}
                  asignadaAMi={elegida.asignada_a === perfil.id}
                  enBot={elegida.estado === "bot"}
                />
              </div>
              {elegida.estado === "emergencia" && (
                <p
                  role="alert"
                  className="flex gap-2 rounded-lg bg-destructive p-3 text-sm font-semibold text-white"
                >
                  <Siren aria-hidden className="size-5 shrink-0" />
                  El cliente escribió una emergencia. El asistente ya le dio el teléfono y no
                  responde más: contesta tú o llámalo.
                </p>
              )}
              <Hilo mensajes={mensajes ?? []} />
              <FormularioRespuesta conversacion={elegida.id} />
            </section>
          )}
        </div>
      )}
    </main>
  );
}
