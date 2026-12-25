import { horaLocal, fechaLocal, hoyEnEcuador } from "@/lib/horario";

type MensajeHilo = { id: string; autor: string; texto: string; creado_en: string };

const ETIQUETA: Record<string, string> = {
  cliente: "Cliente",
  agente: "Asistente",
  persona: "Equipo",
};

// Mensajes de una conversación, como en WhatsApp: el cliente a la izquierda
export function Hilo({ mensajes }: { mensajes: MensajeHilo[] }) {
  const hoy = hoyEnEcuador();
  if (mensajes.length === 0) return <p className="text-sm text-muted-foreground">Sin mensajes.</p>;
  return (
    <ol className="grid gap-2" aria-label="Mensajes">
      {mensajes.map((m) => {
        const cliente = m.autor === "cliente";
        return (
          <li
            key={m.id}
            className={`grid max-w-[85%] gap-1 rounded-2xl px-4 py-2 ${
              cliente
                ? "justify-self-start bg-card"
                : m.autor === "persona"
                  ? "justify-self-end bg-primary text-primary-foreground"
                  : "justify-self-end bg-secondary"
            }`}
          >
            <p className="text-sm whitespace-pre-line">{m.texto}</p>
            <p className="text-xs opacity-70">
              {ETIQUETA[m.autor]} ·{" "}
              {fechaLocal(m.creado_en) === hoy ? "" : `${fechaLocal(m.creado_en)} `}
              {horaLocal(m.creado_en)}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
