// Estados de las citas, igual que la restricción de la tabla citas (S3)
export const ESTADOS_CITA = [
  "pendiente",
  "confirmada",
  "cancelada",
  "no_asistio",
  "atendida",
] as const;
export type EstadoCita = (typeof ESTADOS_CITA)[number];

export const NOMBRE_ESTADO: Record<EstadoCita, string> = {
  pendiente: "Por confirmar",
  confirmada: "Confirmada",
  cancelada: "Cancelada",
  no_asistio: "No asistió",
  atendida: "Atendida",
};

export const CLASE_ESTADO: Record<EstadoCita, string> = {
  pendiente: "bg-marca-crema text-foreground",
  confirmada: "bg-secondary text-secondary-foreground",
  cancelada: "bg-muted text-muted-foreground line-through",
  no_asistio: "bg-muted text-muted-foreground",
  atendida: "bg-primary text-primary-foreground",
};

// Mensajes de las funciones de la base (raise exception ... message = '...')
const MENSAJES: Record<string, string> = {
  turno_ocupado: "Ese horario se acaba de ocupar. Elige otro, por favor.",
  turno_no_disponible: "Ese horario ya no está disponible. Elige otro, por favor.",
  mascota_ocupada: "Esa mascota ya tiene otra cita a esa hora.",
  demasiadas_reservas: "Hiciste muchas reservas seguidas. Escríbenos por WhatsApp y te ayudamos.",
  celular_invalido: "Revisa el número de celular.",
  servicio_no_disponible: "Ese servicio ya no está disponible.",
  extra_no_disponible: "Uno de los extras ya no está disponible.",
  mascota_no_encontrada: "No encontramos esa mascota.",
  cita_cerrada: "Esa cita ya está cerrada y no se puede cambiar.",
  falta_motivo: "Escribe el motivo de la cancelación.",
  sin_permiso: "Tu rol no permite hacer esto.",
  ya_recibida: "Esa mascota ya fue recibida.",
  etapa_hacia_atras: "La visita ya pasó por esa etapa.",
  sin_corte: "Ese servicio no incluye corte.",
  visita_no_encontrada: "No encontramos esa visita.",
};

export function mensajeCita(error: { message?: string } | null | undefined) {
  return (
    (error?.message && MENSAJES[error.message]) ??
    "No pudimos completar la reserva. Inténtalo de nuevo."
  );
}
