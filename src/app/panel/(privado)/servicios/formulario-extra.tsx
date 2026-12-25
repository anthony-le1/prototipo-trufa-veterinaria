"use client";

import { useActionState } from "react";
import { Campo, Casilla, Mensaje } from "@/components/panel/campos";
import { Button } from "@/components/ui/button";
import { guardarExtra } from "./actions";

export type ExtraPanel = {
  id?: string;
  nombre: string;
  precio: number;
  minutos: number;
  activo: boolean;
};

export function FormularioExtra({ extra, editable }: { extra: ExtraPanel; editable: boolean }) {
  const [estado, accion, pendiente] = useActionState(guardarExtra, null);
  const p = `extra-${extra.id ?? "nuevo"}`;

  return (
    <form action={accion} className="grid gap-2">
      <fieldset
        disabled={!editable || pendiente}
        className="grid items-end gap-3 sm:grid-cols-[2fr_1fr_1fr_auto_auto]"
      >
        {extra.id && <input type="hidden" name="id" value={extra.id} />}
        <Campo id={`${p}-nombre`} name="nombre" etiqueta="Extra" defaultValue={extra.nombre} />
        <Campo
          id={`${p}-precio`}
          name="precio"
          etiqueta="Precio ($)"
          type="number"
          step="0.01"
          min="0"
          defaultValue={extra.precio}
        />
        <Campo
          id={`${p}-minutos`}
          name="minutos"
          etiqueta="Minutos"
          type="number"
          min="0"
          defaultValue={extra.minutos}
        />
        <Casilla id={`${p}-activo`} name="activo" etiqueta="Activo" defaultChecked={extra.activo} />
        {editable && (
          <Button type="submit" variant={extra.id ? "outline" : "default"}>
            {pendiente ? "…" : extra.id ? "Guardar" : "Agregar"}
          </Button>
        )}
      </fieldset>
      <Mensaje estado={estado} />
    </form>
  );
}
