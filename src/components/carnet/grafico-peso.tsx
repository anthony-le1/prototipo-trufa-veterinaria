import { kg } from "@/lib/carnet";

// Línea de peso en SVG, dibujada en el servidor (sin atributos style: respeta la CSP)
export function GraficoPeso({
  pesos,
  nombre,
}: {
  pesos: { kg: number; fecha: string }[];
  nombre: string;
}) {
  if (pesos.length === 0)
    return <p className="text-sm text-muted-foreground">Todavía no hay pesos.</p>;
  const ultimo = pesos[pesos.length - 1];
  const valores = pesos.map((p) => Number(p.kg));
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const rango = max - min || 1;
  const x = (i: number) => (pesos.length === 1 ? 300 : 20 + (i * 280) / (pesos.length - 1));
  const y = (v: number) => 100 - ((v - min) / rango) * 60;
  const mes = (f: string) =>
    new Intl.DateTimeFormat("es-EC", { month: "short", timeZone: "UTC" })
      .format(new Date(`${f}T12:00:00Z`))
      .replace(".", "");
  const primero = pesos[0];
  return (
    <svg
      viewBox="0 0 320 130"
      role="img"
      aria-label={`Peso de ${nombre}: de ${kg(Number(primero.kg))} a ${kg(Number(ultimo.kg))}`}
      className="w-full"
    >
      <polyline
        points={valores.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={x(valores.length - 1)} cy={y(Number(ultimo.kg))} r={6} fill="currentColor" />
      <text
        x={x(valores.length - 1)}
        y={y(Number(ultimo.kg)) - 14}
        textAnchor="end"
        fontSize={20}
        fontWeight={600}
        fill="currentColor"
      >
        {kg(Number(ultimo.kg))}
      </text>
      {pesos.map((p, i) => (
        <text
          key={p.fecha}
          x={x(i)}
          y={126}
          textAnchor="middle"
          fontSize={13}
          className="fill-muted-foreground"
        >
          {mes(p.fecha)}
        </text>
      ))}
    </svg>
  );
}
