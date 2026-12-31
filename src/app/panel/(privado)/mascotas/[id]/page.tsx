import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { mostrarCelular } from "@/lib/celular";
import { CLASE_ESTADO, NOMBRE_ESTADO, type EstadoCita } from "@/lib/citas";
import { GraficoPeso } from "@/components/carnet/grafico-peso";
import {
  CLASE_ESTADO_VACUNA,
  NOMBRE_ESTADO_VACUNA,
  estadoVacuna,
  fechaCorta,
  kg,
} from "@/lib/carnet";
import { fechaLarga, fechaLocal, hoyEnEcuador, horaLocal } from "@/lib/horario";
import { formatearDinero } from "@/lib/precios";
import { createClient } from "@/lib/supabase/server";
import { enlaceWhatsApp } from "@/lib/web/whatsapp";
import { FormularioFicha } from "./formulario-ficha";
import { AnularVacuna, EditarConsulta, FormularioConsulta } from "./consultas";
import { EnlaceCarnet, FormularioPeso, FormularioVacuna } from "./salud";

export const metadata: Metadata = { title: "Ficha de la mascota" };

export default async function FichaPage({ params }: { params: Promise<{ id: string }> }) {
  const perfil = await requerirPerfil();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();

  const [
    { data: m },
    { data: citas },
    { data: vacunas },
    { data: pesos },
    { data: enlaces },
    { data: consultas },
    { data: yo },
  ] = await Promise.all([
    supabase
      .from("mascotas")
      .select(
        "id, nombre, especie, raza, tamano, nacimiento, alergias, notas_manejo, duenos (nombre, celular, correo)",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("citas")
      .select(
        "id, periodo, estado, total, profesional_id, servicios (nombre, tipo), profesionales (nombre)",
      )
      .eq("mascota_id", id)
      .order("periodo", { ascending: false })
      .limit(30),
    supabase
      .from("vacunas")
      .select(
        "id, tipo, nombre, aplicada_en, proxima_en, lote, anulada_en, motivo_anulacion, profesionales (nombre)",
      )
      .eq("mascota_id", id)
      .order("aplicada_en", { ascending: false }),
    supabase
      .from("pesos")
      .select("kg, registrado_en")
      .eq("mascota_id", id)
      .order("registrado_en", { ascending: false })
      .limit(12),
    // RLS: solo recepción, gerencia y veterinaria ven los enlaces
    supabase
      .from("enlaces_carnet")
      .select("vence_en, usos, ultimo_uso_en")
      .eq("mascota_id", id)
      .is("revocado_en", null)
      .gt("vence_en", new Date().toISOString())
      .limit(1),
    // RLS: solo la veterinaria y la gerencia leen las notas de consulta
    supabase
      .from("consultas")
      .select(
        "id, cita_id, fecha, motivo, hallazgos, diagnostico, tratamiento, creado_por, creado_en, editado_en, profesionales (nombre)",
      )
      .eq("mascota_id", id)
      .order("fecha", { ascending: false })
      .order("creado_en", { ascending: false }),
    supabase.from("profesionales").select("id").eq("perfil_id", perfil.id).maybeSingle(),
  ]);
  if (!m) notFound();
  const gestiona = perfil.rol === "recepcion" || perfil.rol === "gerencia";
  const vacuna = perfil.rol === "veterinario" || perfil.rol === "gerencia";
  const comparte = gestiona || perfil.rol === "veterinario";
  const veClinica = perfil.rol === "veterinario" || perfil.rol === "gerencia";
  const escribeNotas = perfil.rol === "veterinario" && Boolean(yo);
  // La base vuelve a comprobar el plazo de 24 horas al guardar
  const haceUnDia = new Date(new Date().getTime() - 86_400_000).toISOString();
  const conNota = new Set((consultas ?? []).map((c) => c.cita_id));
  // Consultas suyas de hasta hoy que aún no tienen nota
  const citasSinNota = (citas ?? [])
    .map((c) => ({ ...c, inicio: String(c.periodo).slice(1).split(",")[0].replaceAll('"', "") }))
    .filter(
      (c) =>
        c.servicios?.tipo === "consulta" &&
        c.profesional_id === yo?.id &&
        !["cancelada", "no_asistio"].includes(c.estado) &&
        !conNota.has(c.id) &&
        fechaLocal(c.inicio) <= hoy,
    )
    .map((c) => ({
      id: c.id,
      etiqueta: `${fechaCorta(fechaLocal(c.inicio))}, ${horaLocal(c.inicio)} · ${c.servicios?.nombre}`,
    }));
  const hoy = hoyEnEcuador();
  const enlace = enlaces?.[0];
  const serie = [...(pesos ?? [])]
    .reverse()
    .map((p) => ({ kg: Number(p.kg), fecha: p.registrado_en }));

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

      <div className="grid gap-3 md:grid-cols-[1.3fr_1fr]">
        <section
          aria-labelledby="titulo-vacunas"
          className="grid content-start gap-3 rounded-lg bg-card p-6"
        >
          <h2 id="titulo-vacunas" className="font-titulos text-xl font-medium">
            Vacunas y desparasitación
          </h2>
          {(vacunas ?? []).length === 0 && (
            <p className="text-sm text-muted-foreground">Sin vacunas registradas.</p>
          )}
          <ul className="grid">
            {(vacunas ?? []).map((v) => {
              const estado = estadoVacuna(v.proxima_en, hoy);
              if (v.anulada_en)
                return (
                  <li key={v.id} className="border-b py-2 text-muted-foreground last:border-0">
                    <p>
                      <span className="font-semibold line-through">{v.nombre}</span> · Anulada
                    </p>
                    <p className="text-xs">
                      {fechaCorta(v.aplicada_en)} · {v.motivo_anulacion}
                    </p>
                  </li>
                );
              return (
                <li
                  key={v.id}
                  className="flex flex-wrap items-center justify-between gap-x-3 border-b py-2 last:border-0"
                >
                  <div>
                    <p className="font-semibold">{v.nombre}</p>
                    <p className="text-xs text-muted-foreground">
                      {fechaCorta(v.aplicada_en)}
                      {v.proxima_en && ` → ${fechaCorta(v.proxima_en)}`}
                      {v.lote && ` · lote ${v.lote}`}
                      {v.profesionales && ` · ${v.profesionales.nombre}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-sm font-semibold ${CLASE_ESTADO_VACUNA[estado]}`}>
                      {NOMBRE_ESTADO_VACUNA[estado]}
                    </span>
                    {vacuna && <AnularVacuna mascota={m.id} vacuna={v.id} />}
                  </div>
                </li>
              );
            })}
          </ul>
          {vacuna && (
            <details className="rounded-lg bg-muted p-4">
              <summary className="min-h-11 cursor-pointer content-center font-semibold">
                Registrar vacuna
              </summary>
              <div className="pt-3">
                <FormularioVacuna mascota={m.id} hoy={hoy} />
              </div>
            </details>
          )}
        </section>

        <div className="grid content-start gap-3">
          <section
            aria-labelledby="titulo-peso"
            className="grid gap-3 rounded-lg bg-muted p-6 text-primary"
          >
            <h2 id="titulo-peso" className="font-titulos text-xl font-medium">
              Peso{" "}
              {serie.length > 0 && (
                <span className="text-base">· {kg(serie[serie.length - 1].kg)}</span>
              )}
            </h2>
            <GraficoPeso pesos={serie} nombre={m.nombre} />
            <FormularioPeso mascota={m.id} hoy={hoy} />
          </section>

          {comparte && (
            <section
              aria-labelledby="titulo-carnet"
              className="grid gap-3 rounded-lg bg-secondary p-6"
            >
              <h2 id="titulo-carnet" className="font-titulos text-xl font-medium">
                Carnet para el dueño
              </h2>
              <p className="text-sm">
                {enlace
                  ? `Hay un enlace activo hasta el ${fechaCorta(enlace.vence_en)}. Se abrió ${enlace.usos} ${enlace.usos === 1 ? "vez" : "veces"}.`
                  : "No hay enlace activo. Muestra vacunas, peso y visitas; nunca datos del dueño."}
              </p>
              <EnlaceCarnet mascota={m.id} activo={Boolean(enlace)} />
            </section>
          )}
        </div>
      </div>

      {veClinica && (
        <section aria-labelledby="titulo-consultas" className="grid gap-3 rounded-lg bg-card p-6">
          <h2 id="titulo-consultas" className="font-titulos text-xl font-medium">
            Notas de consulta
          </h2>
          {(consultas ?? []).length === 0 && (
            <p className="text-sm text-muted-foreground">Sin notas de consulta.</p>
          )}
          <ul className="grid gap-3">
            {(consultas ?? []).map((c) => (
              <li key={c.id} className="grid gap-2 rounded-lg bg-secondary p-4">
                <p className="text-xs text-muted-foreground">
                  {fechaCorta(c.fecha)}
                  {c.profesionales && ` · ${c.profesionales.nombre}`}
                  {c.editado_en && " · corregida"}
                </p>
                <p className="font-semibold">{c.motivo}</p>
                <dl className="grid gap-1 text-sm">
                  {(
                    [
                      ["Hallazgos", c.hallazgos],
                      ["Diagnóstico", c.diagnostico],
                      ["Tratamiento", c.tratamiento],
                    ] as const
                  ).map(
                    ([titulo, texto]) =>
                      texto && (
                        <div key={titulo}>
                          <dt className="inline font-semibold">{titulo}: </dt>
                          <dd className="inline whitespace-pre-line">{texto}</dd>
                        </div>
                      ),
                  )}
                </dl>
                {escribeNotas && c.creado_por === perfil.id && c.creado_en > haceUnDia && (
                  <EditarConsulta mascota={m.id} nota={c} />
                )}
              </li>
            ))}
          </ul>
          {escribeNotas && (
            <details className="rounded-lg bg-muted p-4" open={citasSinNota.length > 0}>
              <summary className="min-h-11 cursor-pointer content-center font-semibold">
                Nueva nota de consulta
              </summary>
              <div className="pt-3">
                <FormularioConsulta mascota={m.id} hoy={hoy} citas={citasSinNota} />
              </div>
            </details>
          )}
        </section>
      )}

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
