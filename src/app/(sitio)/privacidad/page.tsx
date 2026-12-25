import type { Metadata } from "next";
import { obtenerDatosSitio } from "@/lib/web/datos";
import { VERSION_AVISO } from "@/lib/schemas/reserva";

export const metadata: Metadata = { title: "Aviso de privacidad" };

// BORRADOR para el prototipo: el texto final lo aprueban la peluquería y un abogado
// (CUMPLIMIENTO.md §4 y regla 8: no se afirma que el sistema cumple la ley).
export default async function PrivacidadPage() {
  const { negocio } = await obtenerDatosSitio();
  const nombre = negocio?.nombre ?? "La peluquería";

  return (
    <main className="mx-auto grid w-[min(760px,100%-40px)] gap-5 pt-6 pb-16 text-lg leading-relaxed">
      <p className="w-fit rounded-full bg-marca-crema px-4 py-1 text-sm font-semibold">
        Borrador de prototipo · versión {VERSION_AVISO}
      </p>
      <h1 className="font-portada text-5xl leading-none text-marca-frambuesa">
        Aviso de privacidad
      </h1>

      <section className="grid gap-2">
        <h2 className="font-titulos text-2xl font-medium">Quién usa tus datos</h2>
        <p>
          {nombre}
          {negocio?.direccion ? `, en ${negocio.direccion}` : ""}. El sistema lo administra un
          proveedor que trabaja por encargo del negocio y no usa tus datos para nada más.
        </p>
      </section>

      <section className="grid gap-2">
        <h2 className="font-titulos text-2xl font-medium">Qué datos pedimos y para qué</h2>
        <ul className="list-disc pl-6">
          <li>
            Tu nombre y celular: para apartar el turno, confirmarlo y avisarte cuando tu mascota
            esté lista.
          </li>
          <li>
            Nombre, raza y tamaño de tu mascota: para calcular el precio y el tiempo de atención.
          </li>
        </ul>
        <p>No pedimos tu dirección, tu cédula ni datos de tu salud.</p>
      </section>

      <section className="grid gap-2">
        <h2 className="font-titulos text-2xl font-medium">Cuánto tiempo los guardamos</h2>
        <p>
          Mientras seas cliente. Si pasan 24 meses sin visitas, quitamos tus datos personales y solo
          quedan las fechas y montos, sin tu nombre.
        </p>
      </section>

      <section className="grid gap-2">
        <h2 className="font-titulos text-2xl font-medium">Promociones</h2>
        <p>
          Reservar un turno no nos autoriza a enviarte promociones. Si algún día las ofrecemos, te
          pediremos permiso por separado.
        </p>
      </section>

      <section className="grid gap-2">
        <h2 className="font-titulos text-2xl font-medium">Tus derechos</h2>
        <p>
          Puedes pedir ver, corregir o borrar tus datos, o una copia de ellos. Escríbenos por
          WhatsApp{negocio?.correo ? ` o a ${negocio.correo}` : ""} y te respondemos en un plazo
          máximo de 10 días.
        </p>
      </section>
    </main>
  );
}
