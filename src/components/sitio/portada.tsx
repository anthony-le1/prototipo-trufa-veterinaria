"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { crearNala, type Nala } from "./crear-nala";

export type BotonPortada = { texto: string; precio: string; enlace: string; gesto: string };

// Gestos que Nala hace sola cuando nadie la toca, y al tocarla
const GESTOS_SOLOS = ["jadea", "curiosa", "lame", "guino", "jadea", "curiosa2", "sacude", "feliz"];
const GESTOS_TOQUE = ["jadea", "guino", "sacude", "lame", "feliz", "huele"];

// Burbujas con posiciones fijas: el servidor y el navegador pintan lo mismo
const BURBUJAS = Array.from({ length: 9 }, (_, i) => ({
  left: 6 + i * 10.5,
  size: 18 + ((i * 37) % 46),
  x: ((i * 23) % 60) - 30,
  s: 11 + ((i * 7) % 9),
  d: (i * 5) % 18,
}));

export function Portada({
  titulo,
  subtitulo,
  botones,
}: {
  titulo: string;
  subtitulo: string;
  botones: BotonPortada[];
}) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const contenedor = useRef<HTMLButtonElement>(null);
  const copete = useRef<HTMLImageElement>(null);
  const nala = useRef<Nala | null>(null);
  const [animada, setAnimada] = useState(false);
  const [espuma, setEspuma] = useState(false);
  const [reventadas, setReventadas] = useState<Set<number>>(new Set());

  function gesto(nombre: string, segundos = 2.4) {
    nala.current?.gesto(nombre, segundos);
    setEspuma(nombre === "bano");
  }

  useEffect(() => {
    const cv = lienzo.current;
    const caja = contenedor.current;
    if (!cv || !caja) return;
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const n = crearNala(cv, () => {
      setAnimada(true);
      if (quieto) {
        n?.foto("calma", 0.5);
        n?.ver(false);
      }
    });
    if (!n) return; // Sin WebGL queda la foto fija
    nala.current = n;
    if (quieto) return;

    let siesta = 0;
    let i = 0;
    n.alCuadro = (S) => {
      const cop = copete.current;
      if (cop) {
        const k = caja.clientWidth / 1200;
        const dx = (Math.sin(S.giro) * 615 + S.lx * 12) * k;
        const dy = (S.sube + S.baja + S.ly * 9 + (1 - Math.cos(S.giro)) * 615 + 14) * k;
        cop.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${S.giro.toFixed(4)}rad)`;
      }
      const t = performance.now();
      if (t > siesta && n.actual() === "calma") {
        const g = GESTOS_SOLOS[i++ % GESTOS_SOLOS.length];
        n.gesto(g, i % 4 === 1 ? 3.4 : 2.2);
        siesta = t + 5000 + Math.random() * 2400;
      }
      if (n.actual() !== "bano") setEspuma(false);
    };

    // La animación se detiene cuando la portada sale de la pantalla
    const vigia = new IntersectionObserver((e) => n.ver(e[0].isIntersecting));
    vigia.observe(caja);

    const portada = caja.parentElement!;
    const mover = (e: PointerEvent) => {
      const r = caja.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      n.mirar((x - 0.52) * 2.1, (y - 0.36) * 2.1);
    };
    portada.addEventListener("pointermove", mover);

    return () => {
      vigia.disconnect();
      portada.removeEventListener("pointermove", mover);
      n.ver(false);
    };
  }, []);

  const toques = useRef(0);

  return (
    <section className="portada" aria-labelledby="titulo-portada">
      <i className="mancha mancha-b" aria-hidden />
      <i className="mancha mancha-a" aria-hidden />

      <div className="portada-texto">
        <h1
          id="titulo-portada"
          className="font-portada text-[clamp(2.75rem,6.5vw,6.4rem)] leading-[0.98] text-marca-frambuesa"
        >
          {titulo}
        </h1>
        <p className="mt-5 mb-7 max-w-[40ch] text-[clamp(1.0625rem,1.35vw,1.3rem)] font-medium">
          {subtitulo}
        </p>
        <div className="flex flex-wrap gap-2">
          {botones.map((b) => (
            <a
              key={b.texto}
              href={b.enlace}
              target="_blank"
              rel="noopener noreferrer"
              onPointerEnter={(e) => e.pointerType === "mouse" && gesto(b.gesto, 2.6)}
              onFocus={() => gesto(b.gesto, 2.6)}
              className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-primary px-5 font-semibold text-primary-foreground transition hover:-translate-y-0.5 hover:bg-marca-frambuesa sm:min-h-14 sm:px-6"
            >
              {b.texto}
              <small className="hidden text-[0.9375rem] font-medium opacity-80 sm:inline">
                {b.precio}
              </small>
            </a>
          ))}
        </div>
      </div>

      <button
        ref={contenedor}
        type="button"
        className={`nala${espuma ? " espuma" : ""}`}
        aria-label="Jugar con Nala: tócala para que cambie de expresión"
        onClick={() => {
          const g = GESTOS_TOQUE[toques.current++ % GESTOS_TOQUE.length];
          gesto(g, g === "jadea" ? 3 : 2);
        }}
      >
        {!animada && (
          <Image
            className="foto-fija"
            src="/img/nala.webp"
            alt=""
            width={980}
            height={1300}
            priority
          />
        )}
        <canvas ref={lienzo} width={10} height={10} />
        <Image
          ref={copete}
          className="copete"
          src="/img/copete.webp"
          alt=""
          width={460}
          height={270}
        />
      </button>

      <div className="espuma-borde" aria-hidden />
      {BURBUJAS.map((b, i) => (
        <button
          key={i}
          type="button"
          tabIndex={-1}
          aria-hidden
          className={`burbuja${reventadas.has(i) ? " revienta" : ""}`}
          style={
            {
              left: `${b.left}%`,
              width: b.size,
              height: b.size,
              "--x": `${b.x}px`,
              "--s": `${b.s}s`,
              "--d": `-${b.d}s`,
            } as React.CSSProperties
          }
          onClick={() => {
            gesto("sacude", 1.4);
            setReventadas((r) => new Set(r).add(i));
            setTimeout(
              () =>
                setReventadas((r) => {
                  const s = new Set(r);
                  s.delete(i);
                  return s;
                }),
              900,
            );
          }}
        />
      ))}
    </section>
  );
}
