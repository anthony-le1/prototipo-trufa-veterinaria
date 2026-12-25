import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { mostrarCelular } from "@/lib/celular";
import { NOMBRE_TAMANO, type Tamano } from "@/lib/precios";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mascotas" };

export default async function MascotasPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const perfil = await requerirPerfil();
  const q = ((await searchParams).q ?? "").trim().slice(0, 40);
  const puedeCrear = perfil.rol === "recepcion" || perfil.rol === "gerencia";
  const supabase = await createClient();

  let consulta = supabase
    .from("mascotas")
    .select("id, nombre, raza, tamano, alergias, duenos (nombre, celular)")
    .eq("activo", true)
    .order("nombre")
    .limit(100);
  // Se escapan los comodines de ILIKE para buscar el texto tal cual
  if (q) consulta = consulta.ilike("nombre", `%${q.replace(/[%_\\]/g, "\\$&")}%`);
  const { data: mascotas, error } = await consulta;

  return (
    <main className="mx-auto grid w-full max-w-4xl gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-titulos text-3xl leading-[1.02] font-medium tracking-[-0.03em]">
          Mascotas
        </h1>
        {puedeCrear && (
          <Link
            href="/panel/mascotas/nueva"
            className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/80"
          >
            + Nueva mascota
          </Link>
        )}
      </div>
      <form role="search" className="flex">
        <label htmlFor="buscar" className="sr-only">
          Buscar por nombre
        </label>
        <input
          id="buscar"
          name="q"
          defaultValue={q}
          placeholder="Buscar por nombre"
          className="h-11 flex-1 rounded-l-full border border-input bg-card px-4"
        />
        <button
          type="submit"
          aria-label="Buscar"
          className="grid h-11 w-14 place-items-center rounded-r-full border border-l-0 border-input bg-card"
        >
          <Search aria-hidden className="size-5" />
        </button>
      </form>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          No pudimos cargar las mascotas.
        </p>
      )}
      {mascotas?.length === 0 && (
        <p className="text-muted-foreground">No hay mascotas con ese nombre.</p>
      )}
      <ul className="grid gap-2">
        {(mascotas ?? []).map((m) => (
          <li key={m.id}>
            <Link
              href={`/panel/mascotas/${m.id}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-card px-5 py-4 hover:bg-secondary"
            >
              <span>
                <span className="text-lg font-semibold">{m.nombre}</span>
                <span className="text-muted-foreground">
                  {m.raza ? ` · ${m.raza}` : ""} · {NOMBRE_TAMANO[m.tamano as Tamano]}
                </span>
                {m.alergias && (
                  <span className="ml-2 rounded-full bg-marca-crema px-2 py-0.5 text-xs font-semibold">
                    Alergias
                  </span>
                )}
              </span>
              {m.duenos && (
                <span className="text-sm text-muted-foreground">
                  {m.duenos.nombre} · {mostrarCelular(m.duenos.celular)}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
