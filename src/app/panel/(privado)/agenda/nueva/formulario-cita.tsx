"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { claseSelect } from "@/components/panel/campos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { horaLocal } from "@/lib/horario";
import { formatearDinero, formatearDuracion } from "@/lib/precios";
import { buscarHuecos, reservarDesdePanel, type Hueco } from "../actions";

type Opcion = { id: string; nombre: string };

export function FormularioCita({
  mascotas,
  servicios,
  extras,
  profesionales,
  inicial,
}: {
  mascotas: { id: string; texto: string }[];
  servicios: (Opcion & { tipo: string; recargo_nudos: number })[];
  extras: (Opcion & { precio: number })[];
  profesionales: (Opcion & { tipo: string })[];
  inicial: { fecha: string; mascota: string };
}) {
  const router = useRouter();
  const [mascota, setMascota] = useState(inicial.mascota);
  const [servicio, setServicio] = useState(servicios[0]?.id ?? "");
  const [nudos, setNudos] = useState(false);
  const [conExtras, setConExtras] = useState<string[]>([]);
  const [fecha, setFecha] = useState(inicial.fecha);
  const [profesional, setProfesional] = useState("");
  const [notas, setNotas] = useState("");
  const [huecos, setHuecos] = useState<Hueco[] | null>(null);
  const [cotizacion, setCotizacion] = useState<{ total: number; minutos: number } | null>(null);
  const [elegido, setElegido] = useState<Hueco | null>(null);
  const [error, setError] = useState("");
  const [pendiente, iniciar] = useTransition();

  const s = servicios.find((x) => x.id === servicio);
  const tipo = s?.tipo === "consulta" ? "veterinario" : "peluquero";
  const datos = () => ({
    mascota,
    servicio,
    nudos: !!s && s.recargo_nudos > 0 && nudos,
    extras: s?.tipo === "consulta" ? [] : conExtras,
    fecha,
    profesional: profesional || undefined,
  });

  // Cualquier cambio invalida los horarios mostrados
  const cambio =
    <T,>(fn: (v: T) => void) =>
    (v: T) => {
      fn(v);
      setHuecos(null);
      setElegido(null);
    };

  function buscar() {
    setError("");
    iniciar(async () => {
      const r = await buscarHuecos(datos());
      if ("error" in r) {
        setError(r.error);
        return;
      }
      setHuecos(r.huecos);
      setCotizacion({ total: r.total, minutos: r.minutos });
    });
  }

  function reservar() {
    if (!elegido) return;
    iniciar(async () => {
      const r = await reservarDesdePanel({
        ...datos(),
        inicio: elegido.inicio,
        profesional: elegido.profesional_id,
        notas,
      });
      if (r.error) {
        setError(r.error);
        buscar();
        return;
      }
      router.push(`/panel/agenda?fecha=${fecha}`);
    });
  }

  // Un horario por hora de inicio y profesional
  const porHora = new Map<string, Hueco[]>();
  for (const h of huecos ?? []) porHora.set(h.inicio, [...(porHora.get(h.inicio) ?? []), h]);

  return (
    <div className="grid gap-3">
      <section className="grid gap-4 rounded-lg bg-card p-6">
        <div className="grid gap-2">
          <Label htmlFor="cita-mascota">Mascota</Label>
          <select
            id="cita-mascota"
            value={mascota}
            onChange={(e) => cambio(setMascota)(e.target.value)}
            className={claseSelect}
          >
            <option value="">Elige una mascota</option>
            {mascotas.map((m) => (
              <option key={m.id} value={m.id}>
                {m.texto}
              </option>
            ))}
          </select>
          <Link href="/panel/mascotas/nueva" className="text-sm underline">
            ¿Es nueva? Regístrala primero
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="cita-servicio">Servicio</Label>
            <select
              id="cita-servicio"
              value={servicio}
              onChange={(e) => {
                cambio(setServicio)(e.target.value);
                setProfesional("");
              }}
              className={claseSelect}
            >
              {servicios.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nombre}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="cita-profesional">Quién atiende</Label>
            <select
              id="cita-profesional"
              value={profesional}
              onChange={(e) => cambio(setProfesional)(e.target.value)}
              className={claseSelect}
            >
              <option value="">Cualquiera libre</option>
              {profesionales
                .filter((p) => p.tipo === tipo)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
            </select>
          </div>
        </div>
        {s?.tipo !== "consulta" && (
          <div className="flex flex-wrap gap-x-5">
            {s && s.recargo_nudos > 0 && (
              <label className="inline-flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-5 accent-primary"
                  checked={nudos}
                  onChange={(e) => cambio(setNudos)(e.target.checked)}
                />
                Con nudos
              </label>
            )}
            {extras.map((e) => (
              <label key={e.id} className="inline-flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-5 accent-primary"
                  checked={conExtras.includes(e.id)}
                  onChange={(ev) =>
                    cambio(setConExtras)(
                      ev.target.checked
                        ? [...conExtras, e.id]
                        : conExtras.filter((x) => x !== e.id),
                    )
                  }
                />
                {e.nombre} +{formatearDinero(e.precio)}
              </label>
            ))}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-[12rem_1fr] sm:items-end">
          <div className="grid gap-2">
            <Label htmlFor="cita-fecha">Fecha</Label>
            <Input
              id="cita-fecha"
              type="date"
              value={fecha}
              onChange={(e) => cambio(setFecha)(e.target.value)}
            />
          </div>
          <Button
            type="button"
            onClick={buscar}
            disabled={!mascota || !servicio || !fecha || pendiente}
          >
            {pendiente && !huecos ? "Buscando…" : "Ver horarios libres"}
          </Button>
        </div>
      </section>

      {huecos && (
        <section aria-live="polite" className="grid gap-4 rounded-lg bg-card p-6">
          <h2 className="font-titulos text-xl font-medium">
            Horarios libres
            {cotizacion && (
              <span className="text-base font-normal text-muted-foreground">
                {" "}
                · {formatearDinero(cotizacion.total)} · {formatearDuracion(cotizacion.minutos)}
              </span>
            )}
          </h2>
          {porHora.size === 0 ? (
            <p className="text-sm text-muted-foreground">No hay horarios libres ese día.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {[...porHora.entries()].map(([inicio, lista]) => {
                const h = lista[0];
                const activo = elegido?.inicio === inicio;
                return (
                  <button
                    key={inicio}
                    type="button"
                    aria-pressed={activo}
                    title={lista.map((x) => x.profesional).join(", ")}
                    onClick={() => setElegido(h)}
                    className={`min-h-11 rounded-full border px-4 text-sm font-medium ${activo ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card"}`}
                  >
                    {horaLocal(inicio)}
                  </button>
                );
              })}
            </div>
          )}
          {elegido && (
            <div className="grid gap-3">
              <p className="text-sm">
                {horaLocal(elegido.inicio)} con <b>{elegido.profesional}</b>
              </p>
              <div className="grid gap-2">
                <Label htmlFor="cita-notas">Nota para el equipo (opcional)</Label>
                <Input
                  id="cita-notas"
                  maxLength={300}
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                />
              </div>
              <Button type="button" onClick={reservar} disabled={pendiente}>
                {pendiente ? "Guardando…" : "Guardar cita"}
              </Button>
            </div>
          )}
        </section>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
