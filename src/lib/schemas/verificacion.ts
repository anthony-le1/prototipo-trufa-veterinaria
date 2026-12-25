import { z } from "zod";

export const esquemaVerificacion = z.object({
  factorId: z.uuid(),
  codigo: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Escribe los 6 números del código"),
});

export type DatosVerificacion = z.infer<typeof esquemaVerificacion>;
