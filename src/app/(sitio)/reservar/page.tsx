import type { Metadata } from "next";
import { hoyEnEcuador } from "@/lib/horario";
import { TAMANOS, type Tamano } from "@/lib/precios";
import { obtenerDatosSitio } from "@/lib/web/datos";
import { Reserva } from "./reserva";

export const metadata: Metadata = {
  title: "Reservar turno",
  description: "Elige servicio, tamaño y horario. El precio y la duración se calculan al momento.",
};

// Los parámetros solo preseleccionan opciones; la base vuelve a validar todo al reservar
export default async function ReservarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ servicios, extras, negocio }, p] = await Promise.all([
    obtenerDatosSitio(),
    searchParams,
  ]);
  const texto = (k: string) => (typeof p[k] === "string" ? (p[k] as string) : "");
  const tamano = TAMANOS.includes(texto("tamano") as Tamano)
    ? (texto("tamano") as Tamano)
    : "pequeno";

  return (
    <main className="mx-auto grid w-[min(1100px,100%-40px)] gap-6 pt-6 pb-16">
      <div>
        <h1 className="font-portada text-[clamp(2.5rem,6vw,4.5rem)] leading-none text-marca-frambuesa">
          Reserva su turno
        </h1>
        <p className="mt-3 max-w-prose text-lg">
          Elige el servicio y el horario. Te confirmamos por WhatsApp y pagas en el local.
        </p>
      </div>
      <Reserva
        servicios={servicios}
        extras={extras}
        whatsapp={negocio?.whatsapp ?? null}
        hoy={hoyEnEcuador()}
        inicial={{
          servicio: servicios.some((s) => s.id === texto("servicio"))
            ? texto("servicio")
            : (servicios[0]?.id ?? ""),
          tamano,
          nudos: texto("nudos") === "1",
          extras: texto("extras")
            .split(",")
            .filter((id) => extras.some((e) => e.id === id)),
        }}
      />
    </main>
  );
}
