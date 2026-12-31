import Link from "next/link";
import { fechaCorta } from "@/lib/carnet";

export type Cifra = { titulo: string; valor: string; detalle?: string; enlace?: string };
export type Dia = { fecha: string; etiqueta: string; atendidas: number };

// Resumen de gerencia (E4): cifras de la semana y citas atendidas por día.
// Una sola serie: barras de un color, sin leyenda; el valor sale al pasar o enfocar
// y en la tabla, para no depender del color ni del ratón.
export function ResumenGerencia({ cifras, dias }: { cifras: Cifra[]; dias: Dia[] }) {
  const maximo = Math.max(1, ...dias.map((d) => d.atendidas));
  const total = dias.reduce((s, d) => s + d.atendidas, 0);
  return (
    <section aria-labelledby="titulo-semana" className="grid gap-3">
      <h2 id="titulo-semana" className="px-1 font-titulos text-2xl font-medium">
        Últimos 7 días
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cifras.map((c) => {
          const contenido = (
            <>
              <span className="text-sm text-muted-foreground">{c.titulo}</span>
              <span className="text-3xl leading-none font-semibold">{c.valor}</span>
              {c.detalle && <span className="text-xs text-muted-foreground">{c.detalle}</span>}
            </>
          );
          return c.enlace ? (
            <Link
              key={c.titulo}
              href={c.enlace}
              className="grid content-start gap-1 rounded-lg bg-card p-5 hover:bg-secondary"
            >
              {contenido}
            </Link>
          ) : (
            <div key={c.titulo} className="grid content-start gap-1 rounded-lg bg-card p-5">
              {contenido}
            </div>
          );
        })}
      </div>

      <figure className="grid gap-3 rounded-lg bg-card p-5">
        <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-semibold">Citas atendidas por día</span>
          <span className="text-sm text-muted-foreground">
            {total} en total · {fechaCorta(dias[0].fecha)} al{" "}
            {fechaCorta(dias[dias.length - 1].fecha)}
          </span>
        </figcaption>
        <div
          role="img"
          aria-label={`Citas atendidas por día: ${dias.map((d) => `${d.etiqueta} ${d.atendidas}`).join(", ")}`}
          className="grid h-40 grid-cols-7 items-end gap-2 border-b border-muted pt-6"
        >
          {dias.map((d) => (
            <div
              key={d.fecha}
              tabIndex={0}
              aria-label={`${d.etiqueta}: ${d.atendidas}`}
              className="group relative flex h-full items-end justify-center rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span
                className="pointer-events-none absolute -top-6 rounded-md bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                aria-hidden
              >
                {d.atendidas}
              </span>
              {/* Barra fina con la punta redondeada y la base recta */}
              <span
                aria-hidden
                className="w-full max-w-6 rounded-t-[4px] bg-marca-frambuesa"
                style={{ height: `${(d.atendidas / maximo) * 100}%` }}
              />
            </div>
          ))}
        </div>
        <div
          aria-hidden
          className="grid grid-cols-7 gap-2 text-center text-xs text-muted-foreground"
        >
          {dias.map((d) => (
            <span key={d.fecha} className="capitalize">
              {d.etiqueta}
            </span>
          ))}
        </div>
        <details className="text-sm">
          <summary className="min-h-11 cursor-pointer content-center text-muted-foreground underline">
            Ver como tabla
          </summary>
          <table className="mt-2 w-full max-w-sm text-left tabular-nums">
            <thead>
              <tr className="border-b">
                <th scope="col" className="py-1 font-semibold">
                  Día
                </th>
                <th scope="col" className="py-1 text-right font-semibold">
                  Atendidas
                </th>
              </tr>
            </thead>
            <tbody>
              {dias.map((d) => (
                <tr key={d.fecha} className="border-b last:border-0">
                  <td className="py-1">{fechaCorta(d.fecha)}</td>
                  <td className="py-1 text-right">{d.atendidas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </figure>
    </section>
  );
}
