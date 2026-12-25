import { z } from "zod";
import { normalizarCelular } from "@/lib/celular";
import { TAMANOS } from "@/lib/precios";

// Versión del aviso de privacidad que se muestra al reservar (/privacidad). Si cambia el texto,
// sube la versión: queda guardada con cada constancia (CUMPLIMIENTO.md §4).
export const VERSION_AVISO = "2026-12-borrador";

export const esquemaCotizacion = z.object({
  servicio: z.guid(),
  tamano: z.enum(TAMANOS),
  nudos: z.boolean(),
  extras: z.array(z.guid()).max(10),
});

export const esquemaBuscarTurnos = esquemaCotizacion.extend({
  fecha: z.iso.date(),
});

export const esquemaReservaWeb = esquemaCotizacion.extend({
  inicio: z.iso.datetime({ offset: true }),
  nombre: z.string().trim().min(2, "Escribe tu nombre").max(80),
  celular: z.string().transform((v, ctx) => {
    const c = normalizarCelular(v);
    if (!c) {
      ctx.addIssue({ code: "custom", message: "Escribe un celular de Ecuador, como 099 123 4567" });
      return z.NEVER;
    }
    return c;
  }),
  mascota: z.string().trim().min(1, "Escribe el nombre de tu mascota").max(40),
  raza: z.string().trim().max(60),
  aviso: z.literal(true, { error: "Debes leer y aceptar el aviso de privacidad" }),
});

export type DatosReservaWeb = z.input<typeof esquemaReservaWeb>;
