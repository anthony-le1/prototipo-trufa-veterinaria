"use client";

import { useActionState } from "react";
import { Mensaje } from "@/components/panel/campos";
import { Button } from "@/components/ui/button";
import { editarMascota } from "../actions";
import { CamposMascota, type MascotaFormulario } from "../campos-mascota";

export function FormularioFicha({ id, mascota }: { id: string; mascota: MascotaFormulario }) {
  const [estado, accion, pendiente] = useActionState(editarMascota.bind(null, id), null);
  return (
    <form action={accion} className="grid gap-4">
      <fieldset disabled={pendiente} className="grid gap-4">
        <legend className="sr-only">Datos de la mascota</legend>
        <CamposMascota m={mascota} />
      </fieldset>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pendiente}>
          {pendiente ? "Guardando…" : "Guardar ficha"}
        </Button>
        <Mensaje estado={estado} />
      </div>
    </form>
  );
}
