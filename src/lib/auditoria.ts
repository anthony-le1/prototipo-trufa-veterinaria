// Pantalla de auditoría (E2): nombres legibles y resumen del detalle.
// La auditoría guarda identificadores y nombres de campos; solo la configuración guarda valores.

export const NOMBRE_TABLA: Record<string, string> = {
  accesos: "Acceso al panel",
  perfiles: "Usuarios",
  negocios: "Datos del negocio",
  servicios: "Servicios",
  servicio_tamanos: "Precios por tamaño",
  extras: "Extras",
  horario_atencion: "Horario",
  excepciones_horario: "Días especiales",
  duenos: "Dueños",
  mascotas: "Mascotas",
  profesionales: "Profesionales",
  citas: "Citas",
  vacunas: "Vacunas",
  pesos: "Pesos",
  consultas: "Notas de consulta",
  enlaces_carnet: "Enlaces del carnet",
  conversaciones: "Mensajes",
};

export const NOMBRE_ACCION: Record<string, string> = {
  crear: "Creó",
  editar: "Editó",
  cambiar_estado: "Cambió el estado",
  cerrar: "Cerró",
  usuario_invitado: "Invitó a un usuario",
  usuario_activado: "Activó un usuario",
  usuario_desactivado: "Desactivó un usuario",
  rol_cambiado: "Cambió un rol",
  contrasena_cambiada: "Cambió su contraseña",
  segundo_factor_activado: "Activó el segundo factor",
  segundo_factor_eliminado: "Quitó el segundo factor",
  cuenta_bloqueada: "Cuenta bloqueada por intentos",
};

const NOMBRE_CAMPO: Record<string, string> = {
  tamano: "tamaño",
  tipo: "tipo",
  dia_semana: "día",
  precio_base: "precio",
  precio: "precio",
  recargo: "recargo",
  recargo_nudos: "recargo por nudos",
  duracion_min: "duración",
  minutos: "minutos",
  minutos_extra: "minutos extra",
  minutos_nudos: "minutos por nudos",
  abre: "abre",
  cierra: "cierra",
  cerrado: "cerrado",
  activo: "activo",
  nombre: "nombre",
  descripcion: "descripción",
  visible_en_web: "visible en la web",
  en_portada: "en portada",
  motivo: "motivo",
  fecha: "fecha",
  anulada_en: "anulación",
  revocado_en: "revocación",
  estado: "estado",
  alergias: "alergias",
  notas_manejo: "notas de manejo",
  celular: "celular",
  correo: "correo",
  recordatorios: "recordatorios",
};

const campo = (c: string) => NOMBRE_CAMPO[c] ?? c.replaceAll("_", " ");

// Valores guardados como códigos
const NOMBRE_VALOR: Record<string, string> = {
  pequeno: "pequeño",
  mediano: "mediano",
  grande: "grande",
  bano: "baño",
  corte: "corte",
  consulta: "consulta",
  recepcion: "recepción",
  gerencia: "gerencia",
  peluquero: "peluquería",
  veterinario: "veterinaria",
  pendiente: "por confirmar",
  confirmada: "confirmada",
  cancelada: "cancelada",
  no_asistio: "no asistió",
  atendida: "atendida",
};

function valor(v: unknown) {
  if (v === null || v === undefined) return "—";
  if (typeof v === "string" && v in NOMBRE_VALOR) return NOMBRE_VALOR[v];
  if (typeof v === "boolean") return v ? "sí" : "no";
  const texto = String(v);
  // Horas "09:00:00" → "09:00"
  return /^\d{2}:\d{2}:00$/.test(texto) ? texto.slice(0, 5) : texto.slice(0, 40);
}

// Campos internos que no aportan a quien revisa
const OCULTOS = new Set(["creado_por", "orden", "imagen", "servicio_id", "dueno_id", "mascota_id"]);

export function resumirDetalle(accion: string, detalle: unknown): string {
  if (!detalle || typeof detalle !== "object") return "";
  const d = detalle as Record<string, unknown>;

  // Mascotas, dueños, vacunas, consultas…: solo los nombres de los campos
  if (Array.isArray(d.campos)) {
    const lista = (d.campos as string[]).filter((c) => !OCULTOS.has(c)).map(campo);
    return accion === "crear" ? "" : `Campos: ${lista.join(", ")}`;
  }
  // Citas
  if ("antes" in d && "despues" in d)
    return `${valor(d.antes)} → ${valor(d.despues)}${d.con_motivo ? " (con motivo)" : ""}`;
  if ("origen" in d && "estado" in d) return `Desde ${d.origen === "web" ? "la web" : "el panel"}`;
  if ("rol" in d || "rol_nuevo" in d) return `Rol: ${valor(d.rol_nuevo ?? d.rol)}`;

  // Precios y horario: valor anterior y nuevo
  const cambios = Object.entries(d)
    .filter(
      ([c, v]) =>
        !OCULTOS.has(c) &&
        v &&
        typeof v === "object" &&
        "despues" in (v as Record<string, unknown>),
    )
    .map(([c, v]) => {
      const { antes, despues } = v as { antes: unknown; despues: unknown };
      return accion === "crear"
        ? `${campo(c)}: ${valor(despues)}`
        : `${campo(c)}: ${valor(antes)} → ${valor(despues)}`;
    });
  return cambios.slice(0, 4).join(" · ") + (cambios.length > 4 ? " · …" : "");
}
