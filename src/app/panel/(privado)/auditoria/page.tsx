import type { Metadata } from "next";
import Link from "next/link";
import { claseSelect } from "@/components/panel/campos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requerirGerencia } from "@/lib/auth/requerir-perfil";
import { NOMBRE_ACCION, NOMBRE_TABLA, resumirDetalle } from "@/lib/auditoria";
import { fechaCorta } from "@/lib/carnet";
import { esFecha, horaLocal, fechaLocal, hoyEnEcuador, sumarDias } from "@/lib/horario";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Auditoría" };

const POR_PAGINA = 50;
const esUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

type Filtros = {
  desde?: string;
  hasta?: string;
  tabla?: string;
  usuario?: string;
  pagina?: string;
};

// Solo lectura: la auditoría no se edita ni se borra (regla 4). RLS deja leerla solo a gerencia.
export default async function AuditoriaPage({ searchParams }: { searchParams: Promise<Filtros> }) {
  await requerirGerencia();
  const f = await searchParams;
  const hoy = hoyEnEcuador();
  const hasta = esFecha(f.hasta) ? f.hasta : hoy;
  const desde = esFecha(f.desde) && f.desde <= hasta ? f.desde : sumarDias(hasta, -6);
  const tabla = f.tabla && f.tabla in NOMBRE_TABLA ? f.tabla : "";
  const usuario = esUuid(f.usuario) ? f.usuario : "";
  const pagina = Math.max(1, Math.min(100, Number.parseInt(f.pagina ?? "1", 10) || 1));

  const supabase = await createClient();
  let consulta = supabase
    .from("auditoria")
    .select("id, accion, tabla, registro_id, detalle, creado_en, perfiles (nombre)", {
      count: "exact",
    })
    .gte("creado_en", `${desde}T00:00:00-05:00`)
    .lt("creado_en", `${sumarDias(hasta, 1)}T00:00:00-05:00`)
    .order("creado_en", { ascending: false })
    .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1);
  if (tabla) consulta = consulta.eq("tabla", tabla);
  if (usuario) consulta = consulta.eq("usuario_id", usuario);

  const [{ data: filas, count, error }, { data: equipo }] = await Promise.all([
    consulta,
    supabase.from("perfiles").select("id, nombre").order("nombre"),
  ]);
  const total = count ?? 0;
  const nombres = new Map((equipo ?? []).map((p) => [p.id, p.nombre]));
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const enlace = (p: number) => {
    const q = new URLSearchParams({ desde, hasta, pagina: String(p) });
    if (tabla) q.set("tabla", tabla);
    if (usuario) q.set("usuario", usuario);
    return `/panel/auditoria?${q}`;
  };

  return (
    <main className="mx-auto grid w-full max-w-5xl gap-3 p-4 sm:p-6">
      <div>
        <h1 className="font-titulos text-3xl leading-[1.02] font-medium tracking-[-0.03em]">
          Auditoría
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Quién hizo qué y cuándo. Nada de esta lista se puede editar ni borrar.
        </p>
      </div>

      <form
        role="search"
        aria-label="Filtrar la auditoría"
        className="grid gap-3 rounded-lg bg-card p-5 sm:grid-cols-[1fr_1fr_1.3fr_1.3fr_auto] sm:items-end"
      >
        <div className="grid gap-2">
          <Label htmlFor="desde">Desde</Label>
          <Input id="desde" name="desde" type="date" defaultValue={desde} max={hoy} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="hasta">Hasta</Label>
          <Input id="hasta" name="hasta" type="date" defaultValue={hasta} max={hoy} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="tabla">Qué</Label>
          <select id="tabla" name="tabla" defaultValue={tabla} className={claseSelect}>
            <option value="">Todo</option>
            {Object.entries(NOMBRE_TABLA).map(([valor, nombre]) => (
              <option key={valor} value={valor}>
                {nombre}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="usuario">Quién</Label>
          <select id="usuario" name="usuario" defaultValue={usuario} className={claseSelect}>
            <option value="">Todo el equipo</option>
            {(equipo ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit">Filtrar</Button>
      </form>

      <section aria-labelledby="titulo-registros" className="grid gap-3 rounded-lg bg-muted p-5">
        <h2 id="titulo-registros" className="font-titulos text-xl font-medium">
          {total === 1 ? "1 registro" : `${total} registros`}
          <span className="text-base font-normal">
            {" "}
            · {fechaCorta(desde)} al {fechaCorta(hasta)}
          </span>
        </h2>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            No pudimos cargar la auditoría.
          </p>
        )}
        {!error && total === 0 && (
          <p className="text-sm text-muted-foreground">No hay registros con estos filtros.</p>
        )}
        {(filas ?? []).length > 0 && (
          <div className="overflow-x-auto rounded-lg bg-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Cuándo
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Quién
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Qué hizo
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Detalle
                  </th>
                </tr>
              </thead>
              <tbody>
                {(filas ?? []).map((a) => (
                  <tr key={a.id} className="border-b align-top last:border-0">
                    <td className="px-4 py-3 whitespace-nowrap">
                      {fechaCorta(fechaLocal(a.creado_en))}, {horaLocal(a.creado_en)}
                    </td>
                    <td className="px-4 py-3">
                      {/* En los accesos actúa el servicio de autenticación: se muestra a la persona */}
                      {a.perfiles?.nombre ||
                        (a.tabla === "accesos" && a.registro_id && nombres.get(a.registro_id)) || (
                          <span className="text-muted-foreground">Sistema o web</span>
                        )}
                    </td>
                    <td className="px-4 py-3">
                      {NOMBRE_ACCION[a.accion] ?? a.accion} ·{" "}
                      {a.tabla === "mascotas" && a.registro_id ? (
                        <Link href={`/panel/mascotas/${a.registro_id}`} className="underline">
                          {NOMBRE_TABLA[a.tabla]}
                        </Link>
                      ) : (
                        (NOMBRE_TABLA[a.tabla] ?? a.tabla)
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {a.tabla === "perfiles" && a.registro_id && nombres.get(a.registro_id)
                        ? `${nombres.get(a.registro_id)} · `
                        : ""}
                      {resumirDetalle(a.accion, a.detalle)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {paginas > 1 && (
          <nav aria-label="Páginas" className="flex items-center justify-between gap-3 text-sm">
            {pagina > 1 ? (
              <Link
                href={enlace(pagina - 1)}
                className="inline-flex min-h-11 items-center underline"
              >
                ← Más recientes
              </Link>
            ) : (
              <span />
            )}
            <span>
              Página {pagina} de {paginas}
            </span>
            {pagina < paginas ? (
              <Link
                href={enlace(pagina + 1)}
                className="inline-flex min-h-11 items-center underline"
              >
                Más antiguos →
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </section>
    </main>
  );
}
