"use client";

import { useActionState } from "react";
import { Campo, Mensaje } from "@/components/panel/campos";
import { Button } from "@/components/ui/button";
import { crearMascota } from "../actions";
import { CamposMascota } from "../campos-mascota";

export function FormularioNueva() {
  const [estado, accion, pendiente] = useActionState(crearMascota, null);
  return (
    <form action={accion} className="grid gap-3">
      <fieldset disabled={pendiente} className="grid gap-4 rounded-lg bg-card p-6">
        <legend className="float-left font-titulos text-xl font-medium">Dueño</legend>
        <p className="clear-both text-sm text-muted-foreground">
          Si el celular ya está registrado, la mascota se suma a ese dueño.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            id="dueno_celular"
            etiqueta="Celular"
            required
            inputMode="tel"
            placeholder="099 123 4567"
          />
          <Campo id="dueno_nombre" etiqueta="Nombre" required maxLength={80} />
        </div>
        <Campo id="dueno_correo" etiqueta="Correo (opcional)" type="email" />
      </fieldset>
      <fieldset disabled={pendiente} className="grid gap-4 rounded-lg bg-card p-6">
        <legend className="float-left font-titulos text-xl font-medium">Mascota</legend>
        <div className="clear-both grid gap-4">
          <CamposMascota />
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pendiente}>
          {pendiente ? "Guardando…" : "Guardar"}
        </Button>
        <Mensaje estado={estado} />
      </div>
    </form>
  );
}
