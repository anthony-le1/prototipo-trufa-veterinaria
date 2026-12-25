import { z } from "zod";

const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Usa el formato 09:00");

export const esquemaDia = z
  .object({
    dia_semana: z.number().int().min(1).max(7),
    cerrado: z.boolean(),
    abre: hora.nullable(),
    cierra: hora.nullable(),
  })
  .refine((d) => d.cerrado || (d.abre && d.cierra && d.abre < d.cierra), {
    message: "La hora de cierre debe ser después de la de apertura",
  });

export const esquemaSemana = z.array(esquemaDia).length(7);

export const esquemaExcepcion = z
  .object({
    fecha: z.iso.date("Elige una fecha"),
    motivo: z.string().trim().min(2, "Escribe el motivo").max(80),
    cerrado: z.boolean(),
    abre: hora.nullable(),
    cierra: hora.nullable(),
  })
  .refine((d) => d.cerrado || (d.abre && d.cierra && d.abre < d.cierra), {
    message: "La hora de cierre debe ser después de la de apertura",
  });
