"use client";

import { useActionState } from "react";
import { Casilla, Mensaje } from "@/components/panel/campos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DIAS, hhmm, type FranjaDia } from "@/lib/horario";
import { guardarSemana } from "./actions";

export function FormularioSemana({ semana, editable }: { semana: FranjaDia[]; editable: boolean }) {
  const [estado, accion, pendiente] = useActionState(guardarSemana, null);
  const dia = (d: number) => semana.find((f) => f.dia_semana === d);

  return (
    <form action={accion} className="grid gap-4">
      <fieldset disabled={!editable || pendiente} className="grid gap-2">
        <legend className="sr-only">Horario de cada día</legend>
        {DIAS.map((nombre, i) => {
          const d = i + 1;
          const f = dia(d);
          return (
            <div
              key={d}
              className="grid grid-cols-[6.5rem_1fr_1fr] items-center gap-3 sm:grid-cols-[8rem_9rem_9rem_auto]"
            >
              <span className="font-medium">{nombre}</span>
              <Input
                type="time"
                name={`abre_${d}`}
                aria-label={`${nombre}: abre`}
                defaultValue={hhmm(f?.abre ?? "09:00")}
              />
              <Input
                type="time"
                name={`cierra_${d}`}
                aria-label={`${nombre}: cierra`}
                defaultValue={hhmm(f?.cierra ?? "18:00")}
              />
              <Casilla
                id={`cerrado-${d}`}
                name={`cerrado_${d}`}
                etiqueta="Cerrado"
                defaultChecked={f?.cerrado ?? false}
              />
            </div>
          );
        })}
      </fieldset>
      {editable && (
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={pendiente}>
            {pendiente ? "Guardando…" : "Guardar horario"}
          </Button>
          <Mensaje estado={estado} />
        </div>
      )}
    </form>
  );
}
