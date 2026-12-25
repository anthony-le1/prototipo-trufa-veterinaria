import { headers } from "next/headers";

// IP de quien hace la petición, para los límites de envíos e ingresos.
// En Vercel la cabecera la pone la plataforma; en otro alojamiento hay que revisarlo.
export async function ipDelVisitante() {
  const cabeceras = await headers();
  const ip =
    cabeceras.get("x-real-ip") ??
    cabeceras.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "desconocida";
  return ip.slice(0, 64);
}
