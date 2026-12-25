// La sesión del panel se cierra tras 30 minutos sin actividad (src/proxy.ts).
export const COOKIE_ACTIVIDAD = "trufa-actividad";
export const INACTIVIDAD_MS = 30 * 60 * 1000;

export const opcionesCookieActividad = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/panel",
};
