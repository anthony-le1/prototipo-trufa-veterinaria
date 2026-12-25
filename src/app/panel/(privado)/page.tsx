import type { Metadata } from "next";
import Link from "next/link";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { ALCANCE_ROL, NOMBRE_ROL } from "@/lib/roles";

export const metadata: Metadata = { title: "Panel" };

// Inicio provisional de S1: los módulos (agenda, tablero, carnet) llegan desde S2
export default async function PanelInicioPage() {
  const perfil = await requerirPerfil();
  const nombre = perfil.nombre.split(" ")[0];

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
      <section className="rounded-lg bg-muted p-6">
        <h2 className="font-titulos text-xl font-medium">En construcción</h2>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          La agenda, el tablero del día y el carnet aparecerán aquí a medida que se construyan.
        </p>
        {perfil.rol === "gerencia" && (
          <Link href="/panel/usuarios" className="mt-3 inline-block py-2 text-sm underline">
            Invitar a tu equipo
          </Link>
        )}
      </section>
    </main>
  );
}
