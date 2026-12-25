import { z } from "zod";
import { TAMANOS, TIPOS_SERVICIO } from "@/lib/precios";

// Mismos límites que las restricciones de la tabla servicios (migración S2)
const dinero = z.coerce
  .number({ error: "Escribe un número" })
  .min(0, "No puede ser negativo")
  .max(1000, "Máximo $1000")
  .multipleOf(0.01, "Usa como máximo dos decimales");
const minutos = (max: number) =>
  z.coerce.number({ error: "Escribe un número" }).int("Sin decimales").min(0).max(max);

// Fotos disponibles en public/img para los servicios
export const IMAGENES_SERVICIO = [
  "tinas",
  "salon",
  "revision",
  "caniche",
  "bichon",
  "cachorro",
  "pug",
  "tijera",
] as const;

const casilla = z.preprocess((v) => v === "on" || v === true, z.boolean());

export const esquemaServicio = z.object({
  id: z.guid().optional(),
  nombre: z.string().trim().min(2, "Escribe el nombre").max(60),
  tipo: z.enum(TIPOS_SERVICIO),
  descripcion: z.string().trim().max(160, "Máximo 160 caracteres"),
  precio_base: dinero,
  duracion_min: minutos(480).min(5, "Mínimo 5 minutos"),
  recargo_nudos: dinero,
  minutos_nudos: minutos(240),
  imagen: z.union([z.enum(IMAGENES_SERVICIO), z.literal("")]),
  en_portada: casilla,
  visible_en_web: casilla,
  activo: casilla,
  tamanos: z.array(
    z.object({ tamano: z.enum(TAMANOS), recargo: dinero, minutos_extra: minutos(240) }),
  ),
});

export const esquemaExtra = z.object({
  id: z.guid().optional(),
  nombre: z.string().trim().min(2, "Escribe el nombre").max(40),
  precio: dinero,
  minutos: minutos(120),
  activo: casilla,
});

export type DatosServicio = z.infer<typeof esquemaServicio>;

// FormData de un formulario de servicio → objeto para el esquema
export function leerFormularioServicio(fd: FormData) {
  const texto = (k: string) => String(fd.get(k) ?? "");
  return {
    id: texto("id") || undefined,
    nombre: texto("nombre"),
    tipo: texto("tipo"),
    descripcion: texto("descripcion"),
    precio_base: texto("precio_base"),
    duracion_min: texto("duracion_min"),
    recargo_nudos: texto("recargo_nudos") || "0",
    minutos_nudos: texto("minutos_nudos") || "0",
    imagen: texto("imagen"),
    en_portada: fd.get("en_portada"),
    visible_en_web: fd.get("visible_en_web"),
    activo: fd.get("activo"),
    tamanos: TAMANOS.map((t) => ({
      tamano: t,
      recargo: texto(`recargo_${t}`) || "0",
      minutos_extra: texto(`minutos_${t}`) || "0",
    })),
  };
}
