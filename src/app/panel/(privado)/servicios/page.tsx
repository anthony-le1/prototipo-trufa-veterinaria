import type { Metadata } from "next";
import Link from "next/link";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { NOMBRE_TIPO, TIPOS_SERVICIO, type Tamano, type TipoServicio } from "@/lib/precios";
import { createClient } from "@/lib/supabase/server";
import { FormularioExtra } from "./formulario-extra";
import { FormularioServicio, SERVICIO_NUEVO, type ServicioPanel } from "./formulario-servicio";

export const metadata: Metadata = { title: "Servicios y precios" };

export default async function ServiciosPage() {
  const perfil = await requerirPerfil();
  const editable = perfil.rol === "gerencia";
  const supabase = await createClient();

  const [{ data: servicios, error }, { data: extras }] = await Promise.all([
    supabase
      .from("servicios")
      .select("*, servicio_tamanos (tamano, recargo, minutos_extra)")
      .order("activo", { ascending: false })
      .order("orden"),
    supabase.from("extras").select("id, nombre, precio, minutos, activo").order("orden"),
  ]);

  const lista: ServicioPanel[] = (servicios ?? []).map((s) => ({
    ...s,
    precio_base: Number(s.precio_base),
    recargo_nudos: Number(s.recargo_nudos),
    tamanos: s.servicio_tamanos.map((t) => ({
      tamano: t.tamano as Tamano,
      recargo: Number(t.recargo),
      minutos_extra: t.minutos_extra,
    })),
  }));

  return (
    <main className="mx-auto grid w-full max-w-4xl gap-3 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-titulos text-3xl leading-[1.02] font-medium tracking-[-0.03em]">
            Servicios y precios
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {editable
              ? "Lo que guardes aquí es lo que muestra la web."
              : "Solo gerencia puede cambiar servicios y precios."}
          </p>
        </div>
        <Link href="/" target="_blank" className="py-2 text-sm underline">
          Ver la web
        </Link>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          No pudimos cargar los servicios.
        </p>
      )}

      {TIPOS_SERVICIO.map((tipo: TipoServicio) => {
        const delTipo = lista.filter((s) => s.tipo === tipo);
        if (!delTipo.length) return null;
        return (
          <section key={tipo} aria-labelledby={`tipo-${tipo}`} className="grid gap-3">
            <h2 id={`tipo-${tipo}`} className="mt-3 font-titulos text-xl font-medium">
              {NOMBRE_TIPO[tipo]}
            </h2>
            {delTipo.map((s) => (
              <details key={s.id} className="group rounded-lg bg-card">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-6 py-4">
                  <span className="font-medium">
                    {s.nombre}
                    {!s.activo && <span className="text-muted-foreground"> · desactivado</span>}
                    {s.activo && !s.visible_en_web && (
                      <span className="text-muted-foreground"> · oculto en la web</span>
                    )}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    ${s.precio_base} · {s.duracion_min} min
                    <span
                      className="ml-2 inline-block transition group-open:rotate-180"
                      aria-hidden
                    >
                      ▾
                    </span>
                  </span>
                </summary>
                <div className="px-6 pb-6">
                  <FormularioServicio servicio={s} editable={editable} />
                </div>
              </details>
            ))}
          </section>
        );
      })}

      {editable && (
        <details className="rounded-lg bg-secondary">
          <summary className="flex min-h-14 cursor-pointer list-none items-center px-6 py-4 font-medium">
            + Nuevo servicio
          </summary>
          <div className="px-6 pb-6">
            <FormularioServicio servicio={SERVICIO_NUEVO} editable />
          </div>
        </details>
      )}

      <section aria-labelledby="titulo-extras" className="mt-3 grid gap-3 rounded-lg bg-muted p-6">
        <h2 id="titulo-extras" className="font-titulos text-xl font-medium">
          Extras
        </h2>
        {(extras ?? []).map((e) => (
          <FormularioExtra
            key={e.id}
            extra={{ ...e, precio: Number(e.precio) }}
            editable={editable}
          />
        ))}
        {editable && (
          <FormularioExtra extra={{ nombre: "", precio: 0, minutos: 0, activo: true }} editable />
        )}
      </section>
    </main>
  );
}
