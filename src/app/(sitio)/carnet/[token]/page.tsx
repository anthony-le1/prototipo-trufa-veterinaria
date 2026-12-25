import { PawPrint } from "lucide-react";
import type { Metadata } from "next";
import { GraficoPeso } from "@/components/carnet/grafico-peso";
import { secretoServidor } from "@/lib/auth/secreto-servidor";
import {
  CLASE_ESTADO_VACUNA,
  NOMBRE_ESTADO_VACUNA,
  edad,
  estadoVacuna,
  fechaCorta,
  type Carnet,
} from "@/lib/carnet";
import { ipDelVisitante } from "@/lib/ip";
import { clientePublico } from "@/lib/web/datos";
import { enlaceWhatsApp } from "@/lib/web/whatsapp";

// El enlace es privado: no se indexa ni viaja en la cabecera Referer
export const metadata: Metadata = {
  title: "Carnet de la mascota",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

async function leerCarnet(token: string): Promise<Carnet | "limite" | null> {
  const { data, error } = await clientePublico().rpc("ver_carnet", {
    p_secreto: secretoServidor(),
    p_ip: await ipDelVisitante(),
    p_token: token,
  });
  if (error) {
    // Solo el código: el token nunca va a los registros
    console.error("ver_carnet:", error.code);
    return error.message === "demasiadas_consultas" ? "limite" : null;
  }
  return (data as unknown as Carnet | null) ?? null;
}

export default async function CarnetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const carnet = /^[A-Za-z0-9_-]{43}$/.test(token) ? await leerCarnet(token) : null;

  if (!carnet || carnet === "limite") {
    return (
      <main className="mx-auto grid w-[min(640px,100%-40px)] gap-4 pt-16 pb-24 text-center">
        <h1 className="font-portada text-5xl leading-none text-marca-frambuesa">
          Enlace no disponible
        </h1>
        <p className="text-lg">
          {carnet === "limite"
            ? "Hubo demasiadas consultas seguidas. Intenta otra vez en unos minutos."
            : "Este enlace no existe, venció o fue revocado. Pide uno nuevo en la clínica."}
        </p>
      </main>
    );
  }

  const { mascota: m, vacunas, pesos, visitas, negocio, hoy } = carnet;
  const detalle = [m.raza ?? (m.especie === "gato" ? "Gato" : "Perro"), edad(m.nacimiento, hoy)]
    .filter(Boolean)
    .join(", ");
  const porVencer = vacunas.find(
    (v) => estadoVacuna(v.proxima_en, hoy) !== "al_dia" && v.proxima_en,
  );

  return (
    <main className="mx-auto grid w-[min(1200px,100%-40px)] gap-5 pt-4 pb-16">
      <h1 className="font-portada text-[clamp(2.5rem,6vw,4.5rem)] leading-none">
        Carnet de {m.nombre}
      </h1>
      <div className="grid gap-4 md:grid-cols-[1fr_1.4fr_1.2fr]">
        <section
          aria-label="Mascota"
          className="relative flex min-h-80 flex-col justify-end overflow-hidden rounded-[22px] bg-marca-rosa p-6 md:row-span-2"
        >
          <PawPrint aria-hidden className="absolute top-8 right-8 size-24 text-primary/15" />
          <h2 className="font-portada text-5xl leading-none">{m.nombre}</h2>
          <p className="mt-2">
            {detalle}.{m.alergias && ` Alergias: ${m.alergias}.`}
          </p>
        </section>

        <section
          aria-labelledby="t-vacunas"
          className="grid content-start gap-3 rounded-[22px] bg-card p-6 md:row-span-2"
        >
          <h2 id="t-vacunas" className="border-b pb-3 font-titulos text-2xl font-medium">
            Vacunas
          </h2>
          {vacunas.length === 0 && (
            <p className="text-sm text-muted-foreground">Sin vacunas registradas.</p>
          )}
          <ul className="grid">
            {vacunas.map((v) => {
              const estado = estadoVacuna(v.proxima_en, hoy);
              return (
                <li
                  key={v.nombre}
                  className="flex items-center justify-between gap-3 border-b py-3 last:border-0"
                >
                  <div>
                    <p className="font-semibold">{v.nombre}</p>
                    <p className="text-sm text-muted-foreground">
                      {v.proxima_en
                        ? `${v.tipo === "desparasitacion" ? "Próxima" : estado === "al_dia" ? "Vence" : "Refuerzo"}: ${fechaCorta(v.proxima_en)}`
                        : `Aplicada: ${fechaCorta(v.aplicada_en)}`}
                    </p>
                  </div>
                  <span className={`text-sm font-semibold ${CLASE_ESTADO_VACUNA[estado]}`}>
                    {NOMBRE_ESTADO_VACUNA[estado]}
                  </span>
                </li>
              );
            })}
          </ul>
          <a
            href={enlaceWhatsApp(
              negocio.whatsapp,
              porVencer
                ? `Hola, quiero agendar el refuerzo de ${porVencer.nombre} para ${m.nombre}.`
                : `Hola, quiero agendar una cita para ${m.nombre}.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-6 font-semibold text-primary-foreground hover:bg-marca-frambuesa"
          >
            {porVencer ? "Agendar refuerzo" : "Agendar cita"}
          </a>
        </section>

        <section
          aria-labelledby="t-peso"
          className="grid content-start gap-2 rounded-[22px] bg-muted p-6 text-primary"
        >
          <h2 id="t-peso" className="font-titulos text-2xl font-medium">
            Peso
          </h2>
          <GraficoPeso pesos={pesos} nombre={m.nombre} />
        </section>

        <section
          aria-labelledby="t-visitas"
          className="grid content-start gap-2 rounded-[22px] bg-secondary p-6"
        >
          <h2
            id="t-visitas"
            className="border-b border-primary/15 pb-3 font-titulos text-2xl font-medium"
          >
            Últimas visitas
          </h2>
          {visitas.length === 0 && (
            <p className="text-sm text-muted-foreground">Todavía no hay visitas.</p>
          )}
          <ul>
            {visitas.map((v) => (
              <li key={v.fecha} className="border-b border-primary/15 py-3 last:border-0">
                <p className="font-semibold">{v.servicio}</p>
                <p className="text-sm text-muted-foreground">
                  {v.fecha.slice(0, 10) === hoy ? "Hoy" : fechaCorta(v.fecha)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="text-sm text-muted-foreground">
        Carnet de {negocio.nombre}. Este enlace es personal y vence el {fechaCorta(carnet.vence_en)}
        .
      </p>
    </main>
  );
}
