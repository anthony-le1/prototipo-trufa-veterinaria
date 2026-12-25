"use client";

import { CalendarCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { fechaLarga, fechaLocal, horaLocal, sumarDias } from "@/lib/horario";
import {
  cotizar,
  formatearDinero,
  formatearDuracion,
  NOMBRE_TAMANO,
  TAMANOS,
  type Tamano,
} from "@/lib/precios";
import type { ExtraWeb, ServicioWeb } from "@/lib/web/datos";
import { enlaceWhatsApp } from "@/lib/web/whatsapp";
import { buscarTurnos, reservarTurno, type ResultadoReserva } from "./actions";

const opcion =
  "inline-flex min-h-11 cursor-pointer items-center rounded-full border border-input bg-card px-4 text-sm font-medium has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring";
const campo = "h-11 w-full rounded-full border border-input bg-card px-4";
const DIAS_A_MOSTRAR = 14;

const diaCorto = (fecha: string) => {
  const [a, m, d] = fecha.split("-").map(Number);
  const f = new Date(Date.UTC(a, m - 1, d));
  return {
    semana: new Intl.DateTimeFormat("es-EC", { weekday: "short", timeZone: "UTC" }).format(f),
    dia: d,
  };
};

export function Reserva({
  servicios,
  extras,
  whatsapp,
  hoy,
  inicial,
}: {
  servicios: ServicioWeb[];
  extras: ExtraWeb[];
  whatsapp: string | null;
  hoy: string;
  inicial: { servicio: string; tamano: Tamano; nudos: boolean; extras: string[] };
}) {
  const [servicioId, setServicioId] = useState(inicial.servicio);
  const [tamano, setTamano] = useState<Tamano>(inicial.tamano);
  const [nudos, setNudos] = useState(inicial.nudos);
  const [conExtras, setConExtras] = useState<string[]>(inicial.extras);
  const [fecha, setFecha] = useState(sumarDias(hoy, 0));
  const [turnos, setTurnos] = useState<string[] | null>(null);
  const [errorTurnos, setErrorTurnos] = useState("");
  const [inicio, setInicio] = useState("");
  const [cargando, iniciarCarga] = useTransition();
  const [enviando, iniciarEnvio] = useTransition();
  const [resultado, setResultado] = useState<ResultadoReserva | null>(null);

  const servicio = servicios.find((s) => s.id === servicioId);
  const esConsulta = servicio?.tipo === "consulta";
  const conNudos = !!servicio && servicio.recargo_nudos > 0 && nudos;
  const extrasElegidos = esConsulta ? [] : extras.filter((e) => conExtras.includes(e.id));
  const cotizacion = servicio
    ? cotizar(servicio, { tamano, nudos: conNudos, extras: extrasElegidos })
    : null;

  // Cada cambio de servicio, tamaño, extras o día vuelve a pedir los horarios libres
  const clave = [
    servicioId,
    tamano,
    conNudos,
    extrasElegidos.map((e) => e.id).join(","),
    fecha,
  ].join("|");
  useEffect(() => {
    if (!servicioId) return;
    iniciarCarga(async () => {
      setInicio("");
      const r = await buscarTurnos({
        servicio: servicioId,
        tamano,
        nudos: conNudos,
        extras: extrasElegidos.map((e) => e.id),
        fecha,
      });
      if ("error" in r) {
        setTurnos([]);
        setErrorTurnos(r.error);
      } else {
        setTurnos(r.turnos);
        setErrorTurnos("");
      }
    });
    // clave resume todas las dependencias
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  if (resultado?.ok) {
    const cuando = `${fechaLarga(fechaLocal(resultado.inicio))} a las ${horaLocal(resultado.inicio)}`;
    return (
      <section
        aria-live="polite"
        className="grid justify-items-start gap-4 rounded-lg bg-card p-6 sm:p-10"
      >
        <CalendarCheck aria-hidden className="size-12 text-marca-frambuesa" />
        <h2 className="font-titulos text-4xl leading-none font-medium tracking-[-0.03em]">
          ¡Listo! Tu turno quedó apartado
        </h2>
        <p className="text-lg">
          {resultado.servicio}, el <span className="font-semibold">{cuando}</span>. Total{" "}
          <span className="font-semibold">{formatearDinero(resultado.total)}</span>, más o menos{" "}
          {formatearDuracion(resultado.minutos)}.
        </p>
        <p className="text-muted-foreground">
          Recepción te escribirá por WhatsApp para confirmarlo. Si no puedes venir, avísanos.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href={enlaceWhatsApp(
              whatsapp,
              `Hola, reservé ${resultado.servicio.toLowerCase()} para el ${cuando}.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center rounded-full bg-primary px-6 font-semibold text-primary-foreground hover:bg-marca-frambuesa"
          >
            Escribir por WhatsApp
          </a>
          <Link href="/" className="inline-flex min-h-12 items-center px-4 underline">
            Volver al inicio
          </Link>
        </div>
      </section>
    );
  }

  function enviar(fd: FormData) {
    iniciarEnvio(async () => {
      const r = await reservarTurno({
        servicio: servicioId,
        tamano,
        nudos: conNudos,
        extras: extrasElegidos.map((e) => e.id),
        inicio,
        nombre: String(fd.get("nombre") ?? ""),
        celular: String(fd.get("celular") ?? ""),
        mascota: String(fd.get("mascota") ?? ""),
        raza: String(fd.get("raza") ?? ""),
        aviso: fd.get("aviso") === "on",
      });
      setResultado(r);
      // Si alguien ganó el turno, se refresca la lista
      if (!r.ok && !r.campo) {
        const t = await buscarTurnos({
          servicio: servicioId,
          tamano,
          nudos: conNudos,
          extras: extrasElegidos.map((e) => e.id),
          fecha,
        });
        if ("turnos" in t) setTurnos(t.turnos);
        setInicio("");
      }
    });
  }

  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="grid gap-3">
        {/* 1. Servicio */}
        <fieldset className="grid gap-4 rounded-lg bg-card p-6">
          <legend className="float-left mb-1 font-titulos text-2xl font-medium">1. Servicio</legend>
          <div className="clear-both flex flex-wrap gap-2">
            {servicios.map((s) => (
              <label key={s.id} className={opcion}>
                <input
                  type="radio"
                  name="servicio"
                  className="sr-only"
                  checked={servicioId === s.id}
                  onChange={() => setServicioId(s.id)}
                />
                {s.nombre}
              </label>
            ))}
          </div>
          <div className="grid gap-2">
            <p className="text-sm text-muted-foreground" id="t-tamano">
              Tamaño de tu mascota
            </p>
            <div role="radiogroup" aria-labelledby="t-tamano" className="flex flex-wrap gap-2">
              {TAMANOS.map((t) => (
                <label key={t} className={opcion}>
                  <input
                    type="radio"
                    name="tamano"
                    className="sr-only"
                    checked={tamano === t}
                    onChange={() => setTamano(t)}
                  />
                  {NOMBRE_TAMANO[t]}
                </label>
              ))}
            </div>
          </div>
          {servicio && servicio.recargo_nudos > 0 && (
            <label className="inline-flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-5 accent-primary"
                checked={nudos}
                onChange={(e) => setNudos(e.target.checked)}
              />
              Tiene el pelo con nudos (+{formatearDinero(servicio.recargo_nudos)})
            </label>
          )}
          {!esConsulta && extras.length > 0 && (
            <div className="grid gap-2">
              <p className="text-sm text-muted-foreground" id="t-extras">
                Extras
              </p>
              <div role="group" aria-labelledby="t-extras" className="flex flex-wrap gap-2">
                {extras.map((e) => (
                  <label key={e.id} className={opcion}>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={conExtras.includes(e.id)}
                      onChange={(ev) =>
                        setConExtras((x) =>
                          ev.target.checked ? [...x, e.id] : x.filter((id) => id !== e.id),
                        )
                      }
                    />
                    {e.nombre} +{formatearDinero(e.precio)}
                  </label>
                ))}
              </div>
            </div>
          )}
        </fieldset>

        {/* 2. Día y hora */}
        <fieldset className="grid gap-4 rounded-lg bg-card p-6">
          <legend className="float-left mb-1 font-titulos text-2xl font-medium">
            2. Día y hora
          </legend>
          <div className="clear-both -mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
            {Array.from({ length: DIAS_A_MOSTRAR }, (_, i) => sumarDias(hoy, i)).map((f) => {
              const { semana, dia } = diaCorto(f);
              return (
                <label
                  key={f}
                  className="grid min-w-16 cursor-pointer justify-items-center rounded-lg border border-input bg-card px-3 py-2 has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
                >
                  <input
                    type="radio"
                    name="fecha"
                    className="sr-only"
                    checked={fecha === f}
                    onChange={() => setFecha(f)}
                    aria-label={fechaLarga(f)}
                  />
                  <span className="text-xs capitalize">{semana.replace(".", "")}</span>
                  <span className="text-xl font-semibold">{dia}</span>
                </label>
              );
            })}
          </div>
          <div aria-live="polite" aria-busy={cargando}>
            {cargando || turnos === null ? (
              <p className="text-sm text-muted-foreground">Buscando horarios…</p>
            ) : errorTurnos ? (
              <p role="alert" className="text-sm text-destructive">
                {errorTurnos}
              </p>
            ) : turnos.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No quedan horarios ese día. Prueba con otro.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {turnos.map((t) => (
                  <label key={t} className={opcion}>
                    <input
                      type="radio"
                      name="inicio"
                      className="sr-only"
                      checked={inicio === t}
                      onChange={() => setInicio(t)}
                    />
                    {horaLocal(t)}
                  </label>
                ))}
              </div>
            )}
          </div>
        </fieldset>

        {/* 3. Datos */}
        <form action={enviar} className="grid gap-4 rounded-lg bg-card p-6">
          <h2 className="font-titulos text-2xl font-medium">3. Tus datos</h2>
          <fieldset disabled={enviando} className="grid gap-4 sm:grid-cols-2">
            <legend className="sr-only">Datos de contacto y de tu mascota</legend>
            <label className="grid gap-2 text-sm font-medium">
              Tu nombre
              <input name="nombre" required maxLength={80} autoComplete="name" className={campo} />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Celular (WhatsApp)
              <input
                name="celular"
                required
                inputMode="tel"
                autoComplete="tel"
                placeholder="099 123 4567"
                className={campo}
              />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Nombre de tu mascota
              <input name="mascota" required maxLength={40} className={campo} />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Raza (opcional)
              <input name="raza" maxLength={60} className={campo} />
            </label>
            <label className="flex items-start gap-3 text-sm sm:col-span-2">
              <input
                name="aviso"
                type="checkbox"
                required
                className="mt-0.5 size-5 shrink-0 accent-primary"
              />
              <span>
                Leí el{" "}
                <Link href="/privacidad" target="_blank" className="underline">
                  aviso de privacidad
                </Link>
                . Usaremos tu nombre y celular solo para este turno y sus avisos.
              </span>
            </label>
          </fieldset>
          {resultado && !resultado.ok && (
            <p role="alert" className="text-sm text-destructive">
              {resultado.error}
            </p>
          )}
          <button
            type="submit"
            disabled={!inicio || enviando}
            className="inline-flex min-h-13 items-center justify-center rounded-full bg-primary px-6 font-semibold text-primary-foreground hover:bg-marca-frambuesa disabled:cursor-not-allowed disabled:opacity-50"
          >
            {enviando
              ? "Reservando…"
              : inicio
                ? `Reservar a las ${horaLocal(inicio)}`
                : "Elige un horario"}
          </button>
        </form>
      </div>

      {/* Resumen fijo al costado en escritorio */}
      <aside className="grid gap-2 rounded-lg bg-primary p-6 text-primary-foreground lg:sticky lg:top-4">
        <h2 className="font-titulos text-xl font-medium">Tu turno</h2>
        <p>{servicio?.nombre ?? "Elige un servicio"}</p>
        <p className="text-sm text-primary-foreground/80">
          {NOMBRE_TAMANO[tamano]}
          {conNudos && " · con nudos"}
          {extrasElegidos.length > 0 &&
            ` · ${extrasElegidos.map((e) => e.nombre.toLowerCase()).join(", ")}`}
        </p>
        <p className="text-sm text-primary-foreground/80 first-letter:uppercase">
          {fechaLarga(fecha)}
          {inicio && ` · ${horaLocal(inicio)}`}
        </p>
        {cotizacion && (
          <div className="mt-2 flex items-end justify-between gap-3 border-t border-primary-foreground/20 pt-3">
            <p className="font-titulos text-4xl leading-none font-medium">
              {formatearDinero(cotizacion.precio)}
            </p>
            <p className="text-sm text-primary-foreground/80">
              {formatearDuracion(cotizacion.minutos)}
            </p>
          </div>
        )}
        <p className="text-xs opacity-70">Pagas en el local, al recoger a tu mascota.</p>
      </aside>
    </div>
  );
}
