import { AlertTriangle, ChevronLeft, ChevronRight, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { mostrarCelular } from "@/lib/celular";
import { CLASE_ESTADO, NOMBRE_ESTADO, type EstadoCita } from "@/lib/citas";
import {
  esFecha,
  fechaLarga,
  horaLocal,
  hoyEnEcuador,
  limitesDelDia,
  sumarDias,
} from "@/lib/horario";
import { formatearDinero, NOMBRE_TAMANO, type Tamano } from "@/lib/precios";
import { createClient } from "@/lib/supabase/server";
import { enlaceWhatsApp } from "@/lib/web/whatsapp";
import { NOMBRE_ETAPA, type Etapa } from "@/lib/visitas";
import { BotonRecibir } from "../tablero/boton-etapa";
import { AccionesCita } from "./acciones-cita";

export const metadata: Metadata = { title: "Agenda" };

// "[2026-12-24 14:00:00+00,2026-12-24 15:00:00+00)" → instantes
function leerPeriodo(periodo: unknown) {
  const [a, b] = String(periodo).slice(1, -1).split(",");
  return { inicio: a.replaceAll('"', ""), fin: b.replaceAll('"', "") };
}

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string }>;
}) {
  const perfil = await requerirPerfil();
  const { fecha: f } = await searchParams;
  const fecha = esFecha(f) ? f : hoyEnEcuador();
  const { desde, hasta } = limitesDelDia(fecha);
  const gestiona = perfil.rol === "recepcion" || perfil.rol === "gerencia";
  const supabase = await createClient();

  const [{ data: profesionales }, { data: citas, error }, { data: miProfesional }] =
    await Promise.all([
      supabase
        .from("profesionales")
        .select("id, nombre, tipo")
        .eq("activo", true)
        .order("tipo")
        .order("orden"),
      supabase
        .from("citas")
        .select(
          "id, periodo, estado, origen, total, notas, nudos, tamano, profesional_id, motivo_cancelacion, servicios (nombre), mascotas (id, nombre, raza, alergias, notas_manejo, duenos (nombre, celular)), cita_extras (extras (nombre)), visitas (etapa)",
        )
        .overlaps("periodo", `[${desde},${hasta})`)
        .order("periodo"),
      supabase.rpc("mi_profesional"),
    ]);

  // El peluquero solo recibe sus citas (RLS): se muestran solo las columnas con citas o la suya
  const columnas = (profesionales ?? []).filter(
    (p) => perfil.rol !== "peluquero" || p.id === miProfesional,
  );
  const activas = (citas ?? []).filter((c) => c.estado !== "cancelada").length;

  return (
    <main className="mx-auto grid w-full max-w-[1440px] gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-titulos text-3xl leading-[1.02] font-medium tracking-[-0.03em] first-letter:uppercase">
            {fechaLarga(fecha)}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {activas === 1 ? "1 cita" : `${activas} citas`}
            {fecha === hoyEnEcuador() && " · hoy"}
          </p>
        </div>
        <nav aria-label="Cambiar de día" className="flex flex-wrap items-center gap-2">
          <Link
            href={`/panel/agenda?fecha=${sumarDias(fecha, -1)}`}
            aria-label="Día anterior"
            className="grid size-11 place-items-center rounded-full border border-input bg-card"
          >
            <ChevronLeft aria-hidden />
          </Link>
          <Link
            href="/panel/agenda"
            className="inline-flex min-h-11 items-center rounded-full border border-input bg-card px-4 text-sm font-medium"
          >
            Hoy
          </Link>
          <Link
            href={`/panel/agenda?fecha=${sumarDias(fecha, 1)}`}
            aria-label="Día siguiente"
            className="grid size-11 place-items-center rounded-full border border-input bg-card"
          >
            <ChevronRight aria-hidden />
          </Link>
          <form action="/panel/agenda" className="flex">
            <label className="sr-only" htmlFor="ir-fecha">
              Ir a una fecha
            </label>
            <input
              id="ir-fecha"
              type="date"
              name="fecha"
              defaultValue={fecha}
              className="h-11 rounded-l-full border border-input bg-card px-4"
            />
            <button
              type="submit"
              className="h-11 rounded-r-full border border-l-0 border-input bg-card px-4 text-sm font-medium"
            >
              Ir
            </button>
          </form>
          {gestiona && (
            <Link
              href={`/panel/agenda/nueva?fecha=${fecha}`}
              className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/80"
            >
              + Nueva cita
            </Link>
          )}
        </nav>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          No pudimos cargar la agenda.
        </p>
      )}

      <div className="grid gap-3 md:grid-cols-[repeat(auto-fit,minmax(300px,1fr))]">
        {columnas.map((p) => {
          const suyas = (citas ?? []).filter((c) => c.profesional_id === p.id);
          return (
            <section
              key={p.id}
              aria-labelledby={`prof-${p.id}`}
              className="grid content-start gap-3 rounded-lg bg-muted p-4"
            >
              <h2 id={`prof-${p.id}`} className="flex items-baseline justify-between gap-2 px-2">
                <span className="font-titulos text-xl font-medium">{p.nombre}</span>
                <span className="text-sm text-muted-foreground capitalize">{p.tipo}</span>
              </h2>
              {suyas.length === 0 && (
                <p className="px-2 pb-2 text-sm text-muted-foreground">Sin citas.</p>
              )}
              {suyas.map((c) => {
                const { inicio, fin } = leerPeriodo(c.periodo);
                const estado = c.estado as EstadoCita;
                const m = c.mascotas;
                const dueno = m?.duenos;
                const extras = c.cita_extras.map((x) => x.extras?.nombre).filter(Boolean);
                return (
                  <article key={c.id} className="grid gap-3 rounded-lg bg-card p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-titulos text-2xl leading-none font-medium">
                        {horaLocal(inicio)}
                        <span className="text-base text-muted-foreground"> a {horaLocal(fin)}</span>
                      </p>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${CLASE_ESTADO[estado]}`}
                      >
                        {NOMBRE_ESTADO[estado]}
                      </span>
                    </div>
                    <div>
                      <p className="text-lg font-semibold">
                        {m ? (
                          <Link
                            href={`/panel/mascotas/${m.id}`}
                            className="underline-offset-4 hover:underline"
                          >
                            {m.nombre}
                          </Link>
                        ) : (
                          "Mascota"
                        )}
                        <span className="font-normal text-muted-foreground">
                          {m?.raza ? ` · ${m.raza}` : ""} · {NOMBRE_TAMANO[c.tamano as Tamano]}
                        </span>
                      </p>
                      <p className="text-sm">
                        {c.servicios?.nombre}
                        {c.nudos && " · con nudos"}
                        {extras.length > 0 && ` · ${extras.join(", ")}`} ·{" "}
                        {formatearDinero(Number(c.total))}
                        {c.origen === "web" && " · reservó en la web"}
                      </p>
                    </div>
                    {(m?.alergias || m?.notas_manejo) && (
                      <p className="flex gap-2 rounded-lg bg-marca-crema p-3 text-sm">
                        <AlertTriangle
                          aria-hidden
                          className="mt-0.5 size-4 shrink-0 text-marca-canela"
                        />
                        <span>
                          {m.alergias && (
                            <>
                              <b>Alergias:</b> {m.alergias}.{" "}
                            </>
                          )}
                          {m.notas_manejo}
                        </span>
                      </p>
                    )}
                    {c.notas && <p className="text-sm text-muted-foreground">Nota: {c.notas}</p>}
                    {estado === "cancelada" && c.motivo_cancelacion && (
                      <p className="text-sm text-muted-foreground">
                        Motivo: {c.motivo_cancelacion}
                      </p>
                    )}
                    {dueno && (
                      <p className="flex flex-wrap items-center gap-x-3 text-sm">
                        <span>
                          {dueno.nombre} · {mostrarCelular(dueno.celular)}
                        </span>
                        {gestiona && estado === "pendiente" && (
                          <a
                            href={enlaceWhatsApp(
                              dueno.celular,
                              `Hola ${dueno.nombre.split(" ")[0]}, te escribimos de Trufa para confirmar el turno de ${m?.nombre} el ${fechaLarga(fecha)} a las ${horaLocal(inicio)}.`,
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 items-center gap-1 underline"
                          >
                            <MessageCircle aria-hidden className="size-4" /> Escribir para confirmar
                          </a>
                        )}
                      </p>
                    )}
                    {c.visitas[0] ? (
                      <Link href="/panel/tablero" className="text-sm font-semibold underline">
                        En el tablero: {NOMBRE_ETAPA[c.visitas[0].etapa as Etapa]}
                      </Link>
                    ) : (
                      gestiona &&
                      fecha === hoyEnEcuador() &&
                      (estado === "pendiente" || estado === "confirmada") && (
                        <BotonRecibir cita={c.id} />
                      )
                    )}
                    <AccionesCita
                      cita={c.id}
                      estado={estado}
                      rol={perfil.rol}
                      esMia={c.profesional_id === miProfesional}
                    />
                  </article>
                );
              })}
            </section>
          );
        })}
      </div>
    </main>
  );
}
