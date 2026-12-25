"use server";

import { secretoServidor } from "@/lib/auth/secreto-servidor";
import { mensajeCita } from "@/lib/citas";
import { ipDelVisitante } from "@/lib/ip";
import { esquemaBuscarTurnos, esquemaReservaWeb, VERSION_AVISO } from "@/lib/schemas/reserva";
import { clientePublico, SLUG_NEGOCIO } from "@/lib/web/datos";

export type ResultadoTurnos = { turnos: string[] } | { error: string };

// Horarios libres de un día. El negocio sale del despliegue (NEGOCIO_SLUG), nunca del navegador.
export async function buscarTurnos(datos: unknown): Promise<ResultadoTurnos> {
  const validado = esquemaBuscarTurnos.safeParse(datos);
  if (!validado.success) return { error: "Revisa los datos del servicio." };
  const d = validado.data;

  const { data, error } = await clientePublico().rpc("turnos_disponibles", {
    p_secreto: secretoServidor(),
    p_slug: SLUG_NEGOCIO,
    p_servicio: d.servicio,
    p_tamano: d.tamano,
    p_nudos: d.nudos,
    p_extras: d.extras,
    p_fecha: d.fecha,
  });
  if (error) {
    console.error("turnos_disponibles:", error.code);
    return { error: mensajeCita(error) };
  }
  return { turnos: (data ?? []).map((t) => t.inicio) };
}

export type ResultadoReserva =
  | { ok: true; total: number; minutos: number; inicio: string; servicio: string }
  | { ok: false; error: string; campo?: string };

export async function reservarTurno(datos: unknown): Promise<ResultadoReserva> {
  const validado = esquemaReservaWeb.safeParse(datos);
  if (!validado.success) {
    const fallo = validado.error.issues[0];
    return {
      ok: false,
      error: fallo?.message ?? "Revisa tus datos.",
      campo: String(fallo?.path[0] ?? ""),
    };
  }
  const d = validado.data;

  const { data, error } = await clientePublico().rpc("reservar_turno_web", {
    p_secreto: secretoServidor(),
    p_ip: await ipDelVisitante(),
    p_slug: SLUG_NEGOCIO,
    p_servicio: d.servicio,
    p_tamano: d.tamano,
    p_nudos: d.nudos,
    p_extras: d.extras,
    p_inicio: d.inicio,
    p_nombre: d.nombre,
    p_celular: d.celular,
    p_mascota: d.mascota,
    p_raza: d.raza,
    p_version_aviso: VERSION_AVISO,
  });
  // Solo el código: nombre y celular nunca van a los registros (regla 3)
  if (error || !data?.[0]) {
    if (error) console.error("reservar_turno_web:", error.code);
    return { ok: false, error: mensajeCita(error) };
  }
  const r = data[0];
  return {
    ok: true,
    total: Number(r.total),
    minutos: r.minutos,
    inicio: r.inicio,
    servicio: r.servicio,
  };
}
