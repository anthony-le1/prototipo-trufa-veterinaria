// Horario de atención. 1 = lunes … 7 = domingo, igual que horario_atencion.dia_semana.
export const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

export type FranjaDia = {
  dia_semana: number;
  cerrado: boolean;
  abre: string | null;
  cierra: string | null;
};

// "09:00:00" → "09:00"
export const hhmm = (hora: string | null) => (hora ? hora.slice(0, 5) : "");

export function textoFranja(f: Pick<FranjaDia, "cerrado" | "abre" | "cierra">) {
  return f.cerrado ? "Cerrado" : `${hhmm(f.abre)} a ${hhmm(f.cierra)}`;
}

// Agrupa días seguidos con el mismo horario: "Lunes a viernes · 09:00 a 18:00"
export function resumirSemana(semana: FranjaDia[]) {
  const ordenada = [...semana].sort((a, b) => a.dia_semana - b.dia_semana);
  const grupos: { desde: number; hasta: number; texto: string }[] = [];
  for (const f of ordenada) {
    const texto = textoFranja(f);
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.texto === texto && ultimo.hasta === f.dia_semana - 1) {
      ultimo.hasta = f.dia_semana;
    } else {
      grupos.push({ desde: f.dia_semana, hasta: f.dia_semana, texto });
    }
  }
  return grupos.map((g) => ({
    dias:
      g.desde === g.hasta
        ? DIAS[g.desde - 1]
        : `${DIAS[g.desde - 1]} a ${DIAS[g.hasta - 1].toLowerCase()}`,
    texto: g.texto,
  }));
}

// Fecha de hoy en Ecuador, "AAAA-MM-DD"
export function hoyEnEcuador() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Guayaquil" }).format(new Date());
}

export function fechaLarga(fecha: string) {
  const [a, m, d] = fecha.split("-").map(Number);
  return new Intl.DateTimeFormat("es-EC", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(a, m - 1, d)));
}
