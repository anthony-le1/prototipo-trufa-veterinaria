"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Mensaje } from "@/components/panel/campos";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cambiarConversacion, probarAgente, responder } from "./actions";

const claseTexto =
  "min-h-20 w-full rounded-2xl border border-input bg-card px-4 py-3 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

export function FormularioRespuesta({ conversacion }: { conversacion: string }) {
  const [estado, accion, pendiente] = useActionState(responder, null);
  const formulario = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado?.ok) formulario.current?.reset();
  }, [estado]);
  return (
    <form ref={formulario} action={accion} className="grid gap-2">
      <input type="hidden" name="conversacion" value={conversacion} />
      <Label htmlFor="texto">Responder como persona del equipo</Label>
      <textarea id="texto" name="texto" required maxLength={1500} className={claseTexto} />
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pendiente}>
          {pendiente ? "Enviando…" : "Enviar"}
        </Button>
        <Mensaje estado={estado?.error ? estado : null} />
      </div>
    </form>
  );
}

export function BotonesConversacion({
  conversacion,
  asignadaAMi,
  enBot,
}: {
  conversacion: string;
  asignadaAMi: boolean;
  enBot: boolean;
}) {
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState("");
  const hacer = (a: "tomar" | "cerrar") =>
    iniciar(async () => setError((await cambiarConversacion(conversacion, a)).error ?? ""));
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!asignadaAMi && (
        <Button variant="outline" disabled={pendiente} onClick={() => hacer("tomar")}>
          Atender yo
        </Button>
      )}
      {!enBot && (
        <Button variant="outline" disabled={pendiente} onClick={() => hacer("cerrar")}>
          Devolver al asistente
        </Button>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function Simulador({ numeros }: { numeros: { celular: string; etiqueta: string }[] }) {
  const [estado, accion, pendiente] = useActionState(probarAgente, null);
  const texto = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (estado?.ok && texto.current) texto.current.value = "";
  }, [estado]);
  return (
    <form action={accion} className="grid gap-3">
      <div className="grid gap-2">
        <Label htmlFor="celular">Escribe como</Label>
        <select
          id="celular"
          name="celular"
          className="h-11 w-full rounded-full border border-input bg-card px-4"
        >
          {numeros.map((n) => (
            <option key={n.celular} value={n.celular}>
              {n.etiqueta}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="texto-prueba">Mensaje del cliente</Label>
        <textarea
          ref={texto}
          id="texto-prueba"
          name="texto"
          required
          maxLength={1500}
          placeholder="Prueba: hola · 1 · horario · 4 · emergencia, mi perro comió veneno"
          className={claseTexto}
        />
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pendiente}>
          {pendiente ? "Enviando…" : "Enviar al asistente"}
        </Button>
        <Mensaje estado={estado?.error ? estado : null} />
      </div>
    </form>
  );
}
