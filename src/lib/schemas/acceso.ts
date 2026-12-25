import { z } from "zod";

export const esquemaAcceso = z.object({
  correo: z
    .string()
    .trim()
    .min(1, "Escribe tu correo")
    .pipe(z.email("Ese correo no parece válido")),
  contrasena: z.string().min(1, "Escribe tu contraseña"),
  tokenCaptcha: z.string().min(1, "Completa la verificación"),
});

export type DatosAcceso = z.infer<typeof esquemaAcceso>;
