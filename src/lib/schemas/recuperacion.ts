import { z } from "zod";

export const esquemaRecuperacion = z.object({
  correo: z
    .string()
    .trim()
    .min(1, "Escribe tu correo")
    .pipe(z.email("Ese correo no parece válido")),
  tokenCaptcha: z.string().min(1, "Completa la verificación"),
});

// El mínimo de caracteres debe coincidir con minimum_password_length en Supabase (D-43)
export const esquemaNuevaContrasena = z
  .object({
    contrasena: z
      .string()
      .min(10, "Usa al menos 10 caracteres")
      .max(72, "Usa como máximo 72 caracteres"),
    confirmacion: z.string().min(1, "Repite la contraseña"),
    codigo: z
      .string()
      .trim()
      .regex(/^(\d{6})?$/, "Escribe los 6 números del código"),
  })
  .refine((d) => d.contrasena === d.confirmacion, {
    path: ["confirmacion"],
    message: "Las contraseñas no coinciden",
  });

export type DatosRecuperacion = z.infer<typeof esquemaRecuperacion>;
export type DatosNuevaContrasena = z.infer<typeof esquemaNuevaContrasena>;
