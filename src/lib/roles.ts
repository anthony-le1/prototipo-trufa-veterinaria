// Roles del panel (README, sección Roles). La base valida los mismos valores en perfiles.rol.
export const ROLES = ["recepcion", "peluquero", "veterinario", "gerencia"] as const;
export type Rol = (typeof ROLES)[number];

export const NOMBRE_ROL: Record<Rol, string> = {
  recepcion: "Recepción",
  peluquero: "Peluquería",
  veterinario: "Veterinaria",
  gerencia: "Gerencia",
};

export const ALCANCE_ROL: Record<Rol, string> = {
  recepcion: "Agenda, mascotas, avisos y cobro.",
  peluquero: "Sus turnos del día y las notas de manejo.",
  veterinario: "Consultas, vacunas, peso y recetas.",
  gerencia: "Servicios, precios, usuarios y reportes. Entra con verificación en dos pasos.",
};

// Roles que deben completar el segundo factor (igual que mi_negocio() en la base)
export const ROLES_CON_DOS_PASOS: readonly Rol[] = ["gerencia"];

export const esRol = (valor: string): valor is Rol => (ROLES as readonly string[]).includes(valor);
