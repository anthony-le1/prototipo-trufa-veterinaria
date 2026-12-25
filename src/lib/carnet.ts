// Carnet de la mascota (S5): lo que devuelve ver_carnet y cómo se muestra

export type Carnet = {
  mascota: {
    nombre: string;
    especie: string;
    raza: string | null;
    tamano: string;
    nacimiento: string | null;
    alergias: string | null;
  };
  negocio: { nombre: string; whatsapp: string | null };
  vence_en: string;
  vacunas: { tipo: string; nombre: string; aplicada_en: string; proxima_en: string | null }[];
  pesos: { kg: number; fecha: string }[];
  visitas: { servicio: string; fecha: string }[];
  hoy: string;
};

export type EstadoVacuna = "vencida" | "por_vencer" | "al_dia" | "aplicada";

// Por vencer: la próxima dosis cae en los próximos 30 días
export function estadoVacuna(proxima: string | null, hoy: string): EstadoVacuna {
  if (!proxima) return "aplicada";
  const dias = (Date.parse(proxima) - Date.parse(hoy)) / 86_400_000;
  if (dias < 0) return "vencida";
  return dias <= 30 ? "por_vencer" : "al_dia";
}

export const NOMBRE_ESTADO_VACUNA: Record<EstadoVacuna, string> = {
  vencida: "Vencida",
  por_vencer: "Por vencer",
  al_dia: "Al día",
  aplicada: "Aplicada",
};

export const CLASE_ESTADO_VACUNA: Record<EstadoVacuna, string> = {
  vencida: "text-destructive",
  por_vencer: "text-marca-canela",
  al_dia: "text-emerald-800",
  aplicada: "text-muted-foreground",
};

// "11 ene 2027" a partir de "AAAA-MM-DD" o de un instante
export function fechaCorta(valor: string) {
  const d = valor.length === 10 ? new Date(`${valor}T12:00:00Z`) : new Date(valor);
  return new Intl.DateTimeFormat("es-EC", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "America/Guayaquil",
  })
    .format(d)
    .replace(".", "");
}

export function edad(nacimiento: string | null, hoy: string) {
  if (!nacimiento) return null;
  const [a, m] = nacimiento.split("-").map(Number);
  const [ah, mh] = hoy.split("-").map(Number);
  const meses = (ah - a) * 12 + (mh - m);
  if (meses < 12) return `${Math.max(meses, 0)} ${meses === 1 ? "mes" : "meses"}`;
  const anios = Math.floor(meses / 12);
  return `${anios} ${anios === 1 ? "año" : "años"}`;
}

export const kg = (n: number) => `${n.toLocaleString("es-EC", { maximumFractionDigits: 2 })} kg`;
