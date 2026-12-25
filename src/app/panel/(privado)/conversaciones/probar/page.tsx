import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Refrescar } from "@/components/panel/refrescar";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";
import { Simulador } from "../controles";
import { Hilo } from "../hilo";

export const metadata: Metadata = { title: "Probar el asistente" };

// Números FICTICIOS: la base rechaza cualquier otro en el simulador
const NUMEROS = [
  { celular: "593990000101", etiqueta: "Carla Demo (dueña de Nala)" },
  { celular: "593990000102", etiqueta: "Luis Demo (dueño de Copete)" },
  { celular: "593990000900", etiqueta: "Número nuevo sin registrar" },
];

export default async function ProbarPage() {
  const perfil = await requerirPerfil();
  if (perfil.rol !== "recepcion" && perfil.rol !== "gerencia") notFound();
  const supabase = await createClient();
  const { data: conversaciones } = await supabase
    .from("conversaciones")
    .select("id, celular, mensajes_whatsapp (id, autor, texto, creado_en)")
    .in(
      "celular",
      NUMEROS.map((n) => n.celular),
    )
    .order("creado_en", { referencedTable: "mensajes_whatsapp" });

  return (
    <main className="mx-auto grid w-full max-w-6xl gap-4 p-4 sm:p-6">
      <Refrescar segundos={5} />
      <div>
        <Link href="/panel/conversaciones" className="text-sm underline">
          ← Mensajes
        </Link>
        <h1 className="mt-1 font-titulos text-3xl leading-[1.02] font-medium tracking-[-0.03em]">
          Probar el asistente
        </h1>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          Escribe como si fueras un cliente. El mensaje sigue el mismo camino que uno real de
          WhatsApp, pero solo con números ficticios: el envío queda «simulado» mientras no haya
          cuenta de Meta.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-[360px_1fr]">
        <section aria-label="Simulador" className="rounded-lg bg-card p-5">
          <Simulador numeros={NUMEROS} />
        </section>
        <div className="grid content-start gap-4">
          {NUMEROS.map((n) => {
            const conv = conversaciones?.find((x) => x.celular === n.celular);
            if (!conv) return null;
            return (
              <section
                key={n.celular}
                aria-label={n.etiqueta}
                className="grid gap-3 rounded-lg bg-muted p-4"
              >
                <h2 className="font-titulos text-lg font-medium">{n.etiqueta}</h2>
                <Hilo mensajes={conv.mensajes_whatsapp.slice(-12)} />
              </section>
            );
          })}
        </div>
      </div>
    </main>
  );
}
