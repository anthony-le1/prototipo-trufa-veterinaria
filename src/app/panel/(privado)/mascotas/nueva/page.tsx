import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { FormularioNueva } from "./formulario-nueva";

export const metadata: Metadata = { title: "Nueva mascota" };

export default async function NuevaMascotaPage() {
  const perfil = await requerirPerfil();
  if (perfil.rol !== "recepcion" && perfil.rol !== "gerencia") redirect("/panel/mascotas");
  return (
    <main className="mx-auto grid w-full max-w-3xl gap-4 p-4 sm:p-6">
      <h1 className="font-titulos text-3xl leading-[1.02] font-medium tracking-[-0.03em]">
        Nueva mascota
      </h1>
      <FormularioNueva />
    </main>
  );
}
