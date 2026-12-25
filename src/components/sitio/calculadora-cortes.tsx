"use client";

import { Check } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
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

const opcion =
  "inline-flex min-h-11 cursor-pointer items-center rounded-full border border-input px-4 text-sm font-medium has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring";

// Elige corte, tamaño, pelaje y extras: el precio y el tiempo salen de los datos del panel
export function CalculadoraCortes({
  cortes,
  extras,
  whatsapp,
}: {
  cortes: ServicioWeb[];
  extras: ExtraWeb[];
  whatsapp: string | null;
}) {
  const [elegido, setElegido] = useState(0);
  const [tamano, setTamano] = useState<Tamano>("pequeno");
  const [nudos, setNudos] = useState(false);
  const [conExtras, setConExtras] = useState<Set<string>>(new Set());

  const corte = cortes[elegido];
  if (!corte) return null;

  const { precio, minutos } = cotizar(corte, {
    tamano,
    nudos,
    extras: extras.filter((e) => conExtras.has(e.id)),
  });

  const nombresExtras = extras
    .filter((e) => conExtras.has(e.id))
    .map((e) => e.nombre.toLowerCase());
  const mensaje =
    `Hola, quiero el corte ${corte.nombre.toLowerCase()} para un perro ${NOMBRE_TAMANO[tamano].toLowerCase()}` +
    (nudos ? " con nudos" : "") +
    (nombresExtras.length ? `, con ${nombresExtras.join(", ")}` : "") +
    ` (${formatearDinero(precio)}).`;

  return (
    <div className="grid gap-3 lg:grid-cols-[repeat(3,minmax(0,1fr))_minmax(300px,1.1fr)]">
      {cortes.map((c, i) => (
        <button
          key={c.id}
          type="button"
          aria-pressed={i === elegido}
          onClick={() => setElegido(i)}
          className="group relative min-h-[320px] overflow-hidden rounded-lg bg-muted text-left text-primary-foreground outline-offset-4"
        >
          {c.imagen && (
            <Image
              src={`/img/${c.imagen}.webp`}
              alt=""
              fill
              sizes="(max-width: 1024px) 100vw, 25vw"
              className="object-cover transition duration-500 group-hover:scale-105"
            />
          )}
          <span
            className={`absolute top-4 right-4 grid size-9 place-items-center rounded-full bg-card text-primary transition ${i === elegido ? "scale-100" : "scale-0"}`}
          >
            <Check aria-hidden className="size-5" />
          </span>
          <span className="absolute inset-x-0 bottom-0 grid gap-1 bg-linear-to-t from-primary/90 to-transparent p-5 pt-16">
            <span className="font-titulos text-2xl leading-none font-medium tracking-[-0.03em]">
              {c.nombre}
            </span>
            <span className="text-sm opacity-90">{c.descripcion}</span>
          </span>
        </button>
      ))}

      <div className="grid content-start gap-4 rounded-lg bg-card p-6">
        <h3 className="font-titulos text-2xl font-medium tracking-[-0.03em]">{corte.nombre}</h3>

        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm text-muted-foreground">Tamaño</legend>
          <div className="flex flex-wrap gap-2">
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
        </fieldset>

        {corte.recargo_nudos > 0 && (
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm text-muted-foreground">Pelaje</legend>
            <div className="flex flex-wrap gap-2">
              {[
                { valor: false, texto: "Cepillado" },
                { valor: true, texto: `Con nudos +${formatearDinero(corte.recargo_nudos)}` },
              ].map((p) => (
                <label key={p.texto} className={opcion}>
                  <input
                    type="radio"
                    name="pelaje"
                    className="sr-only"
                    checked={nudos === p.valor}
                    onChange={() => setNudos(p.valor)}
                  />
                  {p.texto}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {extras.length > 0 && (
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm text-muted-foreground">Extras</legend>
            <div className="flex flex-wrap gap-2">
              {extras.map((e) => (
                <label key={e.id} className={opcion}>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={conExtras.has(e.id)}
                    onChange={(ev) => {
                      const s = new Set(conExtras);
                      if (ev.target.checked) s.add(e.id);
                      else s.delete(e.id);
                      setConExtras(s);
                    }}
                  />
                  {e.nombre} +{formatearDinero(e.precio)}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div className="flex items-end justify-between gap-3" aria-live="polite">
          <p className="font-titulos text-5xl leading-none font-medium tracking-[-0.03em]">
            {formatearDinero(precio)}
          </p>
          <p className="text-sm text-muted-foreground">Listo en {formatearDuracion(minutos)}</p>
        </div>
        <a
          href={`/reservar?${new URLSearchParams({
            servicio: corte.id,
            tamano,
            nudos: nudos ? "1" : "0",
            extras: [...conExtras].join(","),
          })}`}
          className="inline-flex min-h-13 items-center justify-center rounded-full bg-primary px-6 font-semibold text-primary-foreground hover:bg-marca-frambuesa"
        >
          Reservar este corte
        </a>
        <a
          href={enlaceWhatsApp(whatsapp, mensaje)}
          target="_blank"
          rel="noopener noreferrer"
          className="text-center text-sm underline"
        >
          o pregúntalo por WhatsApp
        </a>
      </div>
    </div>
  );
}
