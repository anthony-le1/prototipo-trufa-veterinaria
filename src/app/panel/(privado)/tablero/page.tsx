import { AlertTriangle, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import { Refrescar } from "@/components/panel/refrescar";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { horaLocal, hoyEnEcuador, limitesDelDia } from "@/lib/horario";
import { createClient } from "@/lib/supabase/server";
import { ETAPAS, NOMBRE_ETAPA, siguienteEtapa, type Etapa } from "@/lib/visitas";
import { enlaceWhatsApp } from "@/lib/web/whatsapp";
import { BotonEtapa, BotonRecibir } from "./boton-etapa";

export const metadata: Metadata = { title: "Tablero del día" };

const inicioDe = (periodo: unknown) => String(periodo).slice(1).split(",")[0].replaceAll('"', "");

const minutosDesde = (instante: string) =>
  Math.max(0, Math.round((Date.now() - new Date(instante).getTime()) / 60000));

const ESTADO_AVISO: Record<string, string> = {
  pendiente: "Aviso en cola",
  enviando: "Enviando aviso…",
  enviado: "Aviso enviado por WhatsApp",
  simulado: "Aviso registrado (WhatsApp sin conectar)",
  fallido: "El aviso falló: avísale a mano",
};

export default async function TableroPage() {
  const perfil = await requerirPerfil();
  const gestiona = perfil.rol === "recepcion" || perfil.rol === "gerencia";
  const { desde, hasta } = limitesDelDia(hoyEnEcuador());
  const supabase = await createClient();

  // Citas de hoy con su visita (si ya llegó). RLS: el peluquero recibe solo las suyas.
  const [{ data: citas, error }, { data: miProfesional }] = await Promise.all([
    supabase
      .from("citas")
      .select(
        "id, periodo, estado, profesional_id, servicios (nombre, tipo), profesionales (nombre), mascotas (nombre, raza, alergias, notas_manejo, duenos (nombre, celular)), visitas (id, etapa, actualizado_en)",
      )
      .overlaps("periodo", `[${desde},${hasta})`)
      .in("estado", ["pendiente", "confirmada", "atendida"])
      .order("periodo"),
    supabase.rpc("mi_profesional"),
  ]);

  // Una cita tiene a lo sumo una visita (cita_id es único)
  const filas = (citas ?? []).map((c) => ({ ...c, visita: c.visitas[0] ?? null }));
  const visitaIds = filas.flatMap((c) => (c.visita ? [c.visita.id] : []));
  const { data: avisos } = visitaIds.length
    ? await supabase.from("avisos").select("visita_id, estado").in("visita_id", visitaIds)
    : { data: [] };
  const avisoDe = new Map((avisos ?? []).map((a) => [a.visita_id, a.estado]));

  const porLlegar = filas.filter((c) => !c.visita && c.estado !== "atendida");
  const columnas = ETAPAS.map((etapa) => ({
    etapa,
    citas: filas.filter((c) => c.visita?.etapa === etapa),
  }));

  return (
    <main className="mx-auto grid w-full max-w-[1600px] gap-4 p-4 sm:p-6">
      <Refrescar segundos={10} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-titulos text-3xl leading-[1.02] font-medium tracking-[-0.03em]">
            Tablero del día
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Se actualiza solo cada 10 segundos.</p>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          No pudimos cargar el tablero.
        </p>
      )}

      {porLlegar.length > 0 && (
        <section aria-labelledby="por-llegar" className="grid gap-2 rounded-lg bg-marca-crema p-4">
          <h2 id="por-llegar" className="px-1 font-titulos text-lg font-medium">
            Por llegar ({porLlegar.length})
          </h2>
          <ul className="flex flex-wrap gap-2">
            {porLlegar.map((c) => (
              <li key={c.id} className="flex items-center gap-3 rounded-lg bg-card py-2 pr-2 pl-4">
                <span>
                  <b>{horaLocal(inicioDe(c.periodo))}</b> · {c.mascotas?.nombre} ·{" "}
                  {c.servicios?.nombre}
                </span>
                {gestiona && <BotonRecibir cita={c.id} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-3 overflow-x-auto pb-2 md:grid-cols-[repeat(6,minmax(220px,1fr))]">
        {columnas.map(({ etapa, citas: lista }) => (
          <section
            key={etapa}
            aria-labelledby={`etapa-${etapa}`}
            className={`grid content-start gap-2 rounded-lg p-3 ${etapa === "lista" ? "bg-secondary" : "bg-muted"}`}
          >
            <h2
              id={`etapa-${etapa}`}
              className="flex justify-between px-1 font-titulos text-lg font-medium"
            >
              {NOMBRE_ETAPA[etapa]}
              <span className="text-muted-foreground">{lista.length}</span>
            </h2>
            {lista.map((c) => {
              const v = c.visita!;
              const tipo = c.servicios?.tipo ?? "bano";
              const siguiente = siguienteEtapa(v.etapa as Etapa, tipo);
              const puedeMover =
                siguiente &&
                (gestiona || (c.profesional_id === miProfesional && siguiente !== "entregada"));
              const m = c.mascotas;
              const aviso = avisoDe.get(v.id);
              return (
                <article key={c.id} className="grid gap-2 rounded-lg bg-card p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-lg leading-tight font-semibold">{m?.nombre}</p>
                    <span className="text-xs text-muted-foreground">
                      {etapa === "entregada"
                        ? horaLocal(v.actualizado_en)
                        : `hace ${minutosDesde(v.actualizado_en)} min`}
                    </span>
                  </div>
                  <p className="text-sm">
                    {c.servicios?.nombre} · {c.profesionales?.nombre}
                  </p>
                  {(m?.alergias || m?.notas_manejo) && etapa !== "entregada" && (
                    <p className="flex gap-2 rounded-md bg-marca-crema p-2 text-xs">
                      <AlertTriangle aria-hidden className="size-4 shrink-0 text-marca-canela" />
                      <span>
                        {m.alergias && <b>Alergias: {m.alergias}. </b>}
                        {m.notas_manejo}
                      </span>
                    </p>
                  )}
                  {etapa === "lista" && gestiona && (
                    <p className="text-xs text-muted-foreground" aria-live="polite">
                      {ESTADO_AVISO[aviso ?? "pendiente"]}
                    </p>
                  )}
                  {etapa === "lista" && gestiona && m?.duenos && aviso !== "enviado" && (
                    <a
                      href={enlaceWhatsApp(
                        m.duenos.celular,
                        `Hola ${m.duenos.nombre.split(" ")[0]}, ${m.nombre} ya está lista para recoger en Trufa.`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1 text-sm underline"
                    >
                      <MessageCircle aria-hidden className="size-4" /> Avisar por WhatsApp
                    </a>
                  )}
                  {puedeMover && <BotonEtapa visita={v.id} etapa={siguiente} />}
                </article>
              );
            })}
          </section>
        ))}
      </div>
    </main>
  );
}
