import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { esFecha, hoyEnEcuador } from "@/lib/horario";
import { createClient } from "@/lib/supabase/server";
import { FormularioCita } from "./formulario-cita";

export const metadata: Metadata = { title: "Nueva cita" };

export default async function NuevaCitaPage({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string; mascota?: string }>;
}) {
  const perfil = await requerirPerfil();
  if (perfil.rol !== "recepcion" && perfil.rol !== "gerencia") redirect("/panel/agenda");
  const p = await searchParams;
  const supabase = await createClient();

  const [{ data: mascotas }, { data: servicios }, { data: extras }, { data: profesionales }] =
    await Promise.all([
      supabase
        .from("mascotas")
        .select("id, nombre, raza, tamano, duenos (nombre)")
        .eq("activo", true)
        .order("nombre"),
      supabase
        .from("servicios")
        .select("id, nombre, tipo, recargo_nudos")
        .eq("activo", true)
        .order("orden"),
      supabase.from("extras").select("id, nombre, precio").eq("activo", true).order("orden"),
      supabase.from("profesionales").select("id, nombre, tipo").eq("activo", true).order("orden"),
    ]);

  return (
    <main className="mx-auto grid w-full max-w-3xl gap-4 p-4 sm:p-6">
      <h1 className="font-titulos text-3xl leading-[1.02] font-medium tracking-[-0.03em]">
        Nueva cita
      </h1>
      <FormularioCita
        mascotas={(mascotas ?? []).map((m) => ({
          id: m.id,
          texto: `${m.nombre}${m.raza ? ` (${m.raza})` : ""}${m.duenos ? ` · ${m.duenos.nombre}` : ""}`,
        }))}
        servicios={(servicios ?? []).map((s) => ({ ...s, recargo_nudos: Number(s.recargo_nudos) }))}
        extras={(extras ?? []).map((e) => ({ ...e, precio: Number(e.precio) }))}
        profesionales={profesionales ?? []}
        inicial={{
          fecha: esFecha(p.fecha) && p.fecha >= hoyEnEcuador() ? p.fecha : hoyEnEcuador(),
          mascota: (mascotas ?? []).some((m) => m.id === p.mascota) ? p.mascota! : "",
        }}
      />
    </main>
  );
}
