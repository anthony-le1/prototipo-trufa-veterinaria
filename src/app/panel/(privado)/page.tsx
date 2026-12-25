import type { Metadata } from "next";
import Link from "next/link";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { hoyEnEcuador, horaLocal, limitesDelDia } from "@/lib/horario";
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
    </main>
  );
}
