// Cálculo de precio y duración que se MUESTRA en la web. Al reservar (S3) la base vuelve a
// calcularlo con sus propios datos: este resultado nunca se guarda tal cual (D-04).

export const TAMANOS = ["pequeno", "mediano", "grande"] as const;
export type Tamano = (typeof TAMANOS)[number];

export const NOMBRE_TAMANO: Record<Tamano, string> = {
  pequeno: "Pequeño",
  mediano: "Mediano",
  grande: "Grande",
};

export const TIPOS_SERVICIO = ["bano", "corte", "consulta"] as const;
export type TipoServicio = (typeof TIPOS_SERVICIO)[number];

export const NOMBRE_TIPO: Record<TipoServicio, string> = {
  bano: "Baño",
  corte: "Corte",
  consulta: "Consulta",
};

export type RecargoTamano = { tamano: Tamano; recargo: number; minutos_extra: number };

export type ServicioPrecio = {
  precio_base: number;
  duracion_min: number;
  recargo_nudos: number;
  minutos_nudos: number;
  tamanos: RecargoTamano[];
};

export type ExtraPrecio = { id: string; precio: number; minutos: number };

export function cotizar(
  servicio: ServicioPrecio,
  opciones: { tamano: Tamano; nudos?: boolean; extras?: ExtraPrecio[] },
) {
  const t = servicio.tamanos.find((x) => x.tamano === opciones.tamano);
  let precio = Number(servicio.precio_base) + Number(t?.recargo ?? 0);
  let minutos = servicio.duracion_min + (t?.minutos_extra ?? 0);
  if (opciones.nudos) {
    precio += Number(servicio.recargo_nudos);
    minutos += servicio.minutos_nudos;
  }
  for (const e of opciones.extras ?? []) {
    precio += Number(e.precio);
    minutos += e.minutos;
  }
  return { precio, minutos };
}

// Precio más bajo del servicio, para «desde $18»
export function precioDesde(servicio: ServicioPrecio) {
  const recargos = servicio.tamanos.map((t) => Number(t.recargo));
  return Number(servicio.precio_base) + (recargos.length ? Math.min(...recargos) : 0);
}

export function tieneRecargoPorTamano(servicio: ServicioPrecio) {
  return servicio.tamanos.some((t) => Number(t.recargo) > 0);
}

const formatoDinero = new Intl.NumberFormat("es-EC", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const formatearDinero = (valor: number) => formatoDinero.format(valor);

export function formatearDuracion(minutos: number) {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}
