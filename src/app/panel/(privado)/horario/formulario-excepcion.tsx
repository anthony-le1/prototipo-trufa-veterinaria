"use client";

import { useActionState } from "react";
import { Campo, Casilla, Mensaje } from "@/components/panel/campos";
import { Button } from "@/components/ui/button";
import { guardarExcepcion } from "./actions";

export function FormularioExcepcion() {
  const [estado, accion, pendiente] = useActionState(guardarExcepcion, null);

  return (
    <form action={accion} className="grid gap-3">
      <fieldset
        disabled={pendiente}
        className="grid items-end gap-3 sm:grid-cols-[10rem_1fr_7rem_7rem_auto]"
      >
        <legend className="mb-2 font-medium">Agregar día especial</legend>
        <Campo id="excepcion-fecha" name="fecha" etiqueta="Fecha" type="date" required />
        <Campo
          id="excepcion-motivo"
          name="motivo"
          etiqueta="Motivo"
          placeholder="Feriado"
          required
        />
        <Campo id="excepcion-abre" name="abre" etiqueta="Abre" type="time" />
        <Campo id="excepcion-cierra" name="cierra" etiqueta="Cierra" type="time" />
        <Casilla id="excepcion-cerrado" name="cerrado" etiqueta="Cerrado" defaultChecked />
      </fieldset>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" variant="outline" disabled={pendiente}>
          {pendiente ? "Guardando…" : "Agregar"}
        </Button>
        <Mensaje estado={estado} />
      </div>
    </form>
  );
}
