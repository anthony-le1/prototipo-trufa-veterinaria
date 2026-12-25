// Etapas de la visita, igual que la restricción de la tabla visitas (S4)
export const ETAPAS = ["recibida", "bano", "secado", "corte", "lista", "entregada"] as const;
export type Etapa = (typeof ETAPAS)[number];

export const NOMBRE_ETAPA: Record<Etapa, string> = {
  recibida: "Recibida",
  bano: "En baño",
  secado: "Secado",
  corte: "Corte",
  lista: "Lista",
  entregada: "Entregada",
};

// Botón para pasar a la etapa
export const ACCION_ETAPA: Record<Etapa, string> = {
  recibida: "Recibir",
  bano: "Al baño",
  secado: "A secado",
  corte: "A corte",
  lista: "¡Lista!",
  entregada: "Entregar",
};

// Siguiente etapa según el servicio: el baño no pasa por corte y la consulta va directo a lista
export function siguienteEtapa(actual: Etapa, tipoServicio: string): Etapa | null {
  if (actual === "entregada") return null;
  if (tipoServicio === "consulta") return actual === "lista" ? "entregada" : "lista";
  const i = ETAPAS.indexOf(actual);
  const s = ETAPAS[i + 1];
  return s === "corte" && tipoServicio !== "corte" ? "lista" : s;
}
