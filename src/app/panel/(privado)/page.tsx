import type { Metadata } from "next";
import Link from "next/link";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { ResumenGerencia, type Cifra, type Dia } from "@/components/panel/resumen-gerencia";
import { hoyEnEcuador, horaLocal, limitesDelDia, sumarDias } from "@/lib/horario";
import { formatearDinero } from "@/lib/precios";
import { ALCANCE_ROL, NOMBRE_ROL } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Panel" };

export default async function PanelInicioPage() {
  const perfil = await requerirPerfil();
  const nombre = perfil.nombre.split(" ")[0];
  const { desde, hasta } = limitesDelDia(hoyEnEcuador());
  const supabase = await createClient();

  // RLS ya limita: el peluquero solo cuenta sus citas
  const [{ data: hoy }, { count: porConfirmar }] = await Promise.all([
    supabase
      .from("citas")
      .select("id, periodo, estado, mascotas (nombre), servicios (nombre)")
      .overlaps("periodo", `[${desde},${hasta})`)
      .neq("estado", "cancelada")
      .order("periodo"),
    supabase
      .from("citas")
      .select("id", { count: "exact", head: true })
      .eq("estado", "pendiente")
      .overlaps("periodo", `[${desde},)`),
  ]);
  const ahora = new Date().toISOString();
  const proxima = (hoy ?? []).find(
    (c) =>
      String(c.periodo).slice(1).split(",")[0].replaceAll('"', "") > ahora &&
      c.estado !== "atendida",
  );

  const tarjetas = [
    { titulo: "Citas de hoy", valor: String(hoy?.length ?? 0), enlace: "/panel/agenda" },
    ...(perfil.rol === "recepcion" || perfil.rol === "gerencia"
      ? [{ titulo: "Por confirmar", valor: String(porConfirmar ?? 0), enlace: "/panel/agenda" }]
      : []),
    {
      titulo: "Próxima",
      valor: proxima
        ? `${horaLocal(String(proxima.periodo).slice(1).split(",")[0].replaceAll('"', ""))} · ${proxima.mascotas?.nombre}`
        : "Nada pendiente",
      enlace: "/panel/agenda",
    },
  ];

  const resumen = perfil.rol === "gerencia" ? await resumenSemana(supabase) : null;

  return (
    <main className="mx-auto grid w-full max-w-[1440px] gap-3 p-4 sm:p-6">
      <section className="rounded-lg bg-marca-crema p-6 sm:p-8">
        <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          Panel · {NOMBRE_ROL[perfil.rol]}
        </p>
        <h1 className="mt-2 font-titulos text-4xl leading-[1.02] font-medium tracking-[-0.03em]">
          Hola, {nombre}
        </h1>
        <p className="mt-2 max-w-prose text-muted-foreground">{ALCANCE_ROL[perfil.rol]}</p>
      </section>
      <div className="grid gap-3 sm:grid-cols-3">
        {tarjetas.map((t) => (
          <Link
            key={t.titulo}
            href={t.enlace}
            className="grid gap-1 rounded-lg bg-card p-6 hover:bg-secondary"
          >
            <span className="text-sm text-muted-foreground">{t.titulo}</span>
            <span className="font-titulos text-3xl leading-none font-medium">{t.valor}</span>
          </Link>
        ))}
      </div>
      {resumen && <ResumenGerencia cifras={resumen.cifras} dias={resumen.dias} />}
    </main>
  );
}

type Cliente = Awaited<ReturnType<typeof createClient>>;

// Cifras de los últimos 7 días (hoy incluido). Solo gerencia: RLS deja leer todo el negocio.
async function resumenSemana(supabase: Cliente) {
  const hoy = hoyEnEcuador();
  const primero = sumarDias(hoy, -6);
  const desde = limitesDelDia(primero).desde;
  const hasta = limitesDelDia(hoy).hasta;

  const [
    { data: atendidas },
    { data: avisos },
    { data: vacunas },
    { count: canceladas },
    { count: web },
  ] = await Promise.all([
    supabase
      .from("citas")
      .select("periodo, total")
      .eq("estado", "atendida")
      .overlaps("periodo", `[${desde},${hasta})`),
    supabase
      .from("avisos")
      .select("estado")
      .in("estado", ["enviado", "simulado", "fallido"])
      .gte("creado_en", desde),
    supabase
      .from("vacunas")
      .select("mascota_id, nombre, aplicada_en, proxima_en")
      .is("anulada_en", null),
    supabase
      .from("citas")
      .select("id", { count: "exact", head: true })
      .in("estado", ["cancelada", "no_asistio"])
      .overlaps("periodo", `[${desde},${hasta})`),
    supabase
      .from("citas")
      .select("id", { count: "exact", head: true })
      .eq("origen", "web")
      .gte("creado_en", desde),
  ]);

  const inicio = (p: unknown) => String(p).slice(1).split(",")[0].replaceAll('"', "");
  const porDia = new Map<string, number>();
  for (const c of atendidas ?? []) {
    const f = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Guayaquil" }).format(
      new Date(inicio(c.periodo)),
    );
    porDia.set(f, (porDia.get(f) ?? 0) + 1);
  }
  const dias: Dia[] = Array.from({ length: 7 }, (_, i) => {
    const fecha = sumarDias(primero, i);
    const etiqueta = new Intl.DateTimeFormat("es-EC", { weekday: "short", timeZone: "UTC" })
      .format(new Date(`${fecha}T12:00:00Z`))
      .replace(".", "");
    return { fecha, etiqueta, atendidas: porDia.get(fecha) ?? 0 };
  });

  const ingresos = (atendidas ?? []).reduce((s, c) => s + Number(c.total), 0);
  const enviados = (avisos ?? []).filter((a) => a.estado !== "fallido").length;
  const fallidos = (avisos ?? []).length - enviados;

  // Vacunas por vencer en 30 días: solo la última dosis de cada vacuna de cada mascota
  const ultima = new Map<string, { aplicada_en: string; proxima_en: string | null }>();
  for (const v of vacunas ?? []) {
    const clave = `${v.mascota_id}:${v.nombre.toLowerCase()}`;
    const previa = ultima.get(clave);
    if (!previa || v.aplicada_en > previa.aplicada_en) ultima.set(clave, v);
  }
  const limite = sumarDias(hoy, 30);
  const porVencer = [...ultima.values()].filter(
    (v) => v.proxima_en && v.proxima_en >= hoy && v.proxima_en <= limite,
  ).length;

  const cifras: Cifra[] = [
    {
      titulo: "Citas atendidas",
      valor: String(atendidas?.length ?? 0),
      detalle: `${canceladas ?? 0} canceladas o sin asistir · ${web ?? 0} reservas por la web`,
      enlace: "/panel/agenda",
    },
    {
      titulo: "Ingresos de citas atendidas",
      valor: formatearDinero(ingresos),
      detalle: "Según el precio calculado al reservar",
    },
    {
      titulo: "Avisos al dueño",
      valor: String(enviados),
      detalle: fallidos ? `${fallidos} sin enviar` : "Ninguno falló",
    },
    {
      titulo: "Vacunas por vencer",
      valor: String(porVencer),
      detalle: "En los próximos 30 días",
      enlace: "/panel/mascotas",
    },
  ];
  return { cifras, dias };
}
