"use client";

import Image from "next/image";
import { useState } from "react";

// Antes y después del mismo perro (README: «el antes y el después siempre son del mismo perro»).
// Se arrastra o se usa con las flechas del teclado.
export function Comparador() {
  const [x, setX] = useState(50);

  return (
    <div
      className="comparador relative min-h-[360px] overflow-hidden rounded-lg bg-marca-rosa"
      style={{ "--x": `${x}%` } as React.CSSProperties}
    >
      <Image
        src="/img/despues-h.webp"
        alt="Nala limpia y peinada, con pañuelo de flores"
        fill
        sizes="(max-width: 860px) 100vw, 60vw"
        className="object-cover object-[50%_40%] select-none"
      />
      <Image
        src="/img/antes-h.webp"
        alt="Nala con lodo y despeinada, antes del baño"
        fill
        sizes="(max-width: 860px) 100vw, 60vw"
        className="antes object-cover object-[50%_40%] select-none"
      />
      <span className="pointer-events-none absolute top-5 left-6 font-semibold text-primary-foreground">
        Antes
      </span>
      <span className="pointer-events-none absolute top-5 right-6 font-semibold text-primary-foreground">
        Después
      </span>
      <div className="linea pointer-events-none absolute inset-y-0 -ml-px w-0.5 bg-card">
        <i className="absolute top-[78%] left-1/2 -m-[26px] grid size-[52px] place-items-center rounded-full bg-card shadow-lg">
          <svg
            viewBox="0 0 24 24"
            className="size-6 fill-none stroke-primary stroke-[1.8]"
            aria-hidden
          >
            <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </i>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={x}
        onChange={(e) => setX(Number(e.target.value))}
        aria-label="Comparar antes y después del baño"
        className="absolute inset-0 m-0 size-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}
