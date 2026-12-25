import { z } from "zod";
import { normalizarCelular } from "@/lib/celular";
import { TAMANOS } from "@/lib/precios";

const opcional = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`);

export const esquemaMascota = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre de la mascota").max(40),
  especie: z.enum(["perro", "gato"]),
  raza: opcional(60),
  tamano: z.enum(TAMANOS, { error: "Elige el tamaño" }),
  nacimiento: z.union([z.iso.date(), z.literal("")]),
  alergias: opcional(300),
  notas_manejo: opcional(500),
});

export const esquemaDueno = z.object({
  dueno_nombre: z.string().trim().min(2, "Escribe el nombre del dueño").max(80),
  dueno_celular: z.string().transform((v, ctx) => {
    const c = normalizarCelular(v);
    if (!c) {
      ctx.addIssue({ code: "custom", message: "Escribe un celular de Ecuador, como 099 123 4567" });
      return z.NEVER;
    }
    return c;
  }),
  dueno_correo: z.union([
    z.email("Correo no válido").transform((v) => v.toLowerCase()),
    z.literal(""),
  ]),
});

export const leerMascota = (fd: FormData) => ({
  nombre: fd.get("nombre"),
  especie: fd.get("especie") ?? "perro",
  raza: fd.get("raza") ?? "",
  tamano: fd.get("tamano"),
  nacimiento: fd.get("nacimiento") ?? "",
  alergias: fd.get("alergias") ?? "",
  notas_manejo: fd.get("notas_manejo") ?? "",
});

// Vacíos a null para la base
export const limpiarMascota = (m: z.infer<typeof esquemaMascota>) => ({
  ...m,
  raza: m.raza || null,
  nacimiento: m.nacimiento || null,
  alergias: m.alergias || null,
  notas_manejo: m.notas_manejo || null,
});
