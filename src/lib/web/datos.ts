import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import type { RecargoTamano, TipoServicio } from "@/lib/precios";
import type { Database } from "@/types/database";

// El sitio público lee solo las vistas web_*, sin sesión (anon). Un despliegue = un negocio.
export const SLUG_NEGOCIO = process.env.NEGOCIO_SLUG ?? "trufa-demo";

export function clientePublico() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

export type ServicioWeb = {
  id: string;
  nombre: string;
  tipo: TipoServicio;
  descripcion: string | null;
  precio_base: number;
  duracion_min: number;
  recargo_nudos: number;
  minutos_nudos: number;
  imagen: string | null;
  en_portada: boolean;
  tamanos: RecargoTamano[];
};

export type ExtraWeb = { id: string; nombre: string; precio: number; minutos: number };

export const obtenerDatosSitio = cache(async () => {
  const supabase = clientePublico();
  const [negocio, servicios, extras, horario, excepciones] = await Promise.all([
    supabase
      .from("web_negocios")
      .select("nombre, direccion, whatsapp, correo")
      .eq("slug", SLUG_NEGOCIO)
      .maybeSingle(),
    supabase.from("web_servicios").select("*").eq("negocio_slug", SLUG_NEGOCIO).order("orden"),
    supabase
      .from("web_extras")
      .select("id, nombre, precio, minutos")
      .eq("negocio_slug", SLUG_NEGOCIO)
      .order("orden"),
    supabase
      .from("web_horario")
      .select("dia_semana, cerrado, abre, cierra")
      .eq("negocio_slug", SLUG_NEGOCIO),
    supabase
      .from("web_excepciones")
      .select("fecha, cerrado, abre, cierra, motivo")
      .eq("negocio_slug", SLUG_NEGOCIO)
      .order("fecha")
      .limit(3),
  ]);

  // Solo el código: el error no lleva datos personales, pero tampoco hace falta más
  for (const r of [negocio, servicios, extras, horario, excepciones]) {
    if (r.error) console.error("Sitio público:", r.error.code);
  }

  return {
    negocio: negocio.data,
    servicios: (servicios.data ?? []).map((s) => ({
      id: s.id!,
      nombre: s.nombre!,
      tipo: s.tipo as TipoServicio,
      descripcion: s.descripcion,
      precio_base: Number(s.precio_base),
      duracion_min: s.duracion_min!,
      recargo_nudos: Number(s.recargo_nudos),
      minutos_nudos: s.minutos_nudos!,
      imagen: s.imagen,
      en_portada: !!s.en_portada,
      tamanos: (s.tamanos as RecargoTamano[] | null) ?? [],
    })) satisfies ServicioWeb[],
    extras: (extras.data ?? []).map((e) => ({
      id: e.id!,
      nombre: e.nombre!,
      precio: Number(e.precio),
      minutos: e.minutos!,
    })) satisfies ExtraWeb[],
    horario: (horario.data ?? []).map((h) => ({
      dia_semana: h.dia_semana!,
      cerrado: !!h.cerrado,
      abre: h.abre,
      cierra: h.cierra,
    })),
    excepciones: excepciones.data ?? [],
  };
});
