import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { mostrarCelular } from "@/lib/celular";
import { CLASE_ESTADO, NOMBRE_ESTADO, type EstadoCita } from "@/lib/citas";
import { fechaLarga, fechaLocal, horaLocal } from "@/lib/horario";
import { formatearDinero } from "@/lib/precios";
import { createClient } from "@/lib/supabase/server";
import { enlaceWhatsApp } from "@/lib/web/whatsapp";
import { FormularioFicha } from "./formulario-ficha";

export const metadata: Metadata = { title: "Ficha de la mascota" };

export default async function FichaPage({ params }: { params: Promise<{ id: string }> }) {
  const perfil = await requerirPerfil();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();

  const [{ data: m }, { data: citas }] = await Promise.all([
    supabase
      .from("mascotas")
      .select(
        "id, nombre, especie, raza, tamano, nacimiento, alergias, notas_manejo, duenos (nombre, celular, correo)",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("citas")
      .select("id, periodo, estado, total, servicios (nombre), profesionales (nombre)")
      .eq("mascota_id", id)
      .order("periodo", { ascending: false })
      .limit(30),
  ]);
  if (!m) notFound();
  const gestiona = perfil.rol === "recepcion" || perfil.rol === "gerencia";

  return (
    <main className="mx-auto grid w-full max-w-4xl gap-3 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/panel/mascotas" className="text-sm underline">
            ← Mascotas
          </Link>
          <h1 className="mt-1 font-titulos text-4xl leading-[1.02] font-medium tracking-[-0.03em]">
            {m.nombre}
          </h1>
        </div>
        {gestiona && (
          <Link
            href={`/panel/agenda/nueva?mascota=${m.id}`}
            className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/80"
          >
            + Nueva cita
          </Link>
        )}
      </div>

      {m.duenos && (
        <section
          aria-label="Dueño"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-secondary p-5"
        >
          <p>
            <span className="font-semibold">{m.duenos.nombre}</span> ·{" "}
            {mostrarCelular(m.duenos.celular)}
            {m.duenos.correo && ` · ${m.duenos.correo}`}
          </p>
          <a
            href={enlaceWhatsApp(
              m.duenos.celular,
              `Hola ${m.duenos.nombre.split(" ")[0]}, te escribimos de Trufa.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center text-sm underline"
          >
            Escribir por WhatsApp
          </a>
        </section>
      )}

      <section aria-label="Ficha" className="rounded-lg bg-card p-6">
        <FormularioFicha id={m.id} mascota={m} />
      </section>

      <section aria-labelledby="titulo-historial" className="grid gap-2 rounded-lg bg-muted p-6">
        <h2 id="titulo-historial" className="font-titulos text-xl font-medium">
          Historial de citas
        </h2>
        {(citas ?? []).length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no tiene citas.</p>
        )}
        <ul className="grid gap-2">
          {(citas ?? []).map((c) => {
            const inicio = String(c.periodo).slice(1).split(",")[0].replaceAll('"', "");
            const estado = c.estado as EstadoCita;
            return (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-card px-4 py-3"
              >
                <Link
                  href={`/panel/agenda?fecha=${fechaLocal(inicio)}`}
                  className="underline-offset-4 hover:underline"
                >
                  <span className="first-letter:uppercase inline-block">
                    {fechaLarga(fechaLocal(inicio))}
                  </span>
                  , {horaLocal(inicio)}
                  {" · "}
                  {c.servicios?.nombre} · {c.profesionales?.nombre} ·{" "}
                  {formatearDinero(Number(c.total))}
                </Link>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${CLASE_ESTADO[estado]}`}
                >
                  {NOMBRE_ESTADO[estado]}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
