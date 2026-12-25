import Image from "next/image";
import { CalculadoraCortes } from "@/components/sitio/calculadora-cortes";
import { Comparador } from "@/components/sitio/comparador";
import { Portada, type BotonPortada } from "@/components/sitio/portada";
import { fechaLarga, resumirSemana, textoFranja } from "@/lib/horario";
import {
  formatearDinero,
  formatearDuracion,
  NOMBRE_TAMANO,
  precioDesde,
  tieneRecargoPorTamano,
} from "@/lib/precios";
import { obtenerDatosSitio } from "@/lib/web/datos";
import { enlaceWhatsApp } from "@/lib/web/whatsapp";

const GESTO_POR_TIPO = { bano: "bano", corte: "feliz", consulta: "curiosa" } as const;

// Sitio público. Todo precio y horario sale de las vistas web_*, que gerencia edita en el panel.
export default async function Inicio() {
  const { negocio, servicios, extras, horario, excepciones } = await obtenerDatosSitio();
  const whatsapp = negocio?.whatsapp ?? null;
  const wa = (mensaje: string) => enlaceWhatsApp(whatsapp, mensaje);

  const botones: BotonPortada[] = servicios
    .filter((s) => s.en_portada)
    .map((s) => ({
      texto: s.nombre,
      precio: tieneRecargoPorTamano(s)
        ? `desde ${formatearDinero(precioDesde(s))}`
        : formatearDinero(s.precio_base),
      enlace: `/reservar?servicio=${s.id}`,
      gesto: GESTO_POR_TIPO[s.tipo],
    }));

  // Los cortes con foto van a la calculadora; el resto, a la lista de servicios
  const cortes = servicios.filter((s) => s.tipo === "corte" && !s.en_portada && s.imagen);
  const principales = servicios.filter((s) => !cortes.includes(s));

  return (
    <>
      <Portada
        titulo="Baño, corte y mucho mimo."
        subtitulo="Veterinaria y peluquería canina en Quito."
        botones={botones}
      />

      <main className="mx-auto grid w-[min(1440px,100%-40px)] gap-3 py-3">
        {/* Bloques de inicio: comparador, accesos y servicios */}
        <section id="servicios" className="grid scroll-mt-4 gap-3 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Comparador />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-5">
            <a
              href={`/reservar?servicio=${servicios.find((s) => s.tipo === "bano")?.id ?? ""}`}
              className="group relative min-h-[170px] overflow-hidden rounded-lg"
            >
              <Image
                src="/img/tinas.webp"
                alt=""
                fill
                sizes="(max-width: 640px) 100vw, 20vw"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-linear-to-t from-primary/70 via-transparent to-transparent" />
              <b className="absolute bottom-5 left-5 font-titulos text-2xl font-medium text-primary-foreground">
                Día de baño
              </b>
            </a>
            <a href="#cortes" className="group relative min-h-[170px] overflow-hidden rounded-lg">
              <Image
                src="/img/salon.webp"
                alt=""
                fill
                sizes="(max-width: 640px) 100vw, 20vw"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-linear-to-t from-primary/70 via-transparent to-transparent" />
              <b className="absolute bottom-5 left-5 font-titulos text-2xl font-medium text-primary-foreground">
                Ver los cortes
              </b>
            </a>
            <a
              href={wa("Hola, mi mascota tiene una urgencia.")}
              target="_blank"
              rel="noopener noreferrer"
              className="grid min-h-[170px] content-end rounded-lg bg-destructive p-6 text-primary-foreground sm:col-span-2"
            >
              <b className="font-titulos text-3xl leading-none font-medium tracking-[-0.03em]">
                ¿Es una urgencia?
              </b>
              <span className="mt-2 text-sm opacity-90">
                Escríbenos ya por WhatsApp y te atiende una persona del equipo.
              </span>
            </a>
          </div>

          <div className="rounded-lg bg-card p-6 lg:col-span-12">
            <h2 className="font-titulos text-3xl font-medium tracking-[-0.03em]">
              Servicios y precios
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              El precio cambia según el tamaño de tu perro. Pago en el local.
            </p>
            <ul className="mt-5 grid gap-3 md:grid-cols-3">
              {principales.map((s) => (
                <li key={s.id} className="grid content-start gap-3 rounded-lg bg-background p-5">
                  <div>
                    <h3 className="font-titulos text-xl font-medium">{s.nombre}</h3>
                    {s.descripcion && (
                      <p className="text-sm text-muted-foreground">{s.descripcion}</p>
                    )}
                  </div>
                  {tieneRecargoPorTamano(s) ? (
                    <dl className="grid grid-cols-3 gap-2 text-center">
                      {s.tamanos.map((t) => (
                        <div key={t.tamano} className="rounded-lg bg-muted px-2 py-3">
                          <dt className="text-xs text-muted-foreground">
                            {NOMBRE_TAMANO[t.tamano]}
                          </dt>
                          <dd className="font-titulos text-2xl font-medium">
                            {formatearDinero(s.precio_base + Number(t.recargo))}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="font-titulos text-3xl font-medium">
                      {formatearDinero(s.precio_base)}
                    </p>
                  )}
                  <p className="text-sm text-muted-foreground">
                    Desde {formatearDuracion(s.duracion_min)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {cortes.length > 0 && (
          <section id="cortes" aria-labelledby="titulo-cortes" className="grid scroll-mt-4 gap-3">
            <h2
              id="titulo-cortes"
              className="mt-6 font-portada text-[clamp(2.25rem,5vw,4rem)] leading-none text-marca-frambuesa"
            >
              Elige su corte
            </h2>
            <CalculadoraCortes cortes={cortes} extras={extras} whatsapp={whatsapp} />
          </section>
        )}

        <section
          id="horario"
          aria-labelledby="titulo-horario"
          className="grid scroll-mt-4 gap-3 md:grid-cols-2"
        >
          <div className="rounded-lg bg-primary p-6 text-primary-foreground sm:p-8">
            <h2
              id="titulo-horario"
              className="font-titulos text-3xl font-medium tracking-[-0.03em]"
            >
              Horario
            </h2>
            <dl className="mt-4 grid gap-2">
              {resumirSemana(horario).map((g) => (
                <div
                  key={g.dias}
                  className="flex justify-between gap-4 border-b border-primary-foreground/15 pb-2"
                >
                  <dt>{g.dias}</dt>
                  <dd className="font-semibold">{g.texto}</dd>
                </div>
              ))}
            </dl>
            {excepciones.length > 0 && (
              <ul className="mt-5 grid gap-1 text-sm opacity-90">
                {excepciones.map((x) => (
                  <li key={x.fecha}>
                    {x.motivo} ({fechaLarga(x.fecha!)}):{" "}
                    {textoFranja({
                      cerrado: !!x.cerrado,
                      abre: x.abre,
                      cierra: x.cierra,
                    }).toLowerCase()}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="grid content-between gap-6 rounded-lg bg-secondary p-6 sm:p-8">
            <div>
              <h2 className="font-titulos text-3xl font-medium tracking-[-0.03em]">
                Dónde estamos
              </h2>
              <p className="mt-3 text-lg">{negocio?.direccion ?? "Quito"}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href="/reservar"
                className="inline-flex min-h-13 items-center justify-center rounded-full bg-primary px-6 font-semibold text-primary-foreground hover:bg-marca-frambuesa"
              >
                Reservar turno
              </a>
              <a
                href={wa("Hola, tengo una pregunta.")}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-13 items-center px-4 font-semibold underline"
              >
                Escribir por WhatsApp
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto w-[min(1440px,100%-40px)] py-8 text-sm text-muted-foreground">
        <p>
          Prototipo con marca, mascotas y cifras ficticias. Las fotos son de referencia. El lodo del
          «antes» y la animación de Nala son montajes digitales sobre la misma foto.{" "}
          <a href="/privacidad" className="underline">
            Aviso de privacidad
          </a>
          .
        </p>
      </footer>
    </>
  );
}
