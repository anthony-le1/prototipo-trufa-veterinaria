"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { NOMBRE_ROL, ROLES, type Rol } from "@/lib/roles";
import { cambiarEstadoUsuario, cambiarRolUsuario } from "./actions";

export function AccionesUsuario({
  id,
  nombre,
  rol,
  activo,
}: {
  id: string;
  nombre: string;
  rol: Rol;
  activo: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();
  const accion = activo ? "Desactivar" : "Activar";

  function ejecutar(cambio: () => Promise<{ ok: true } | { error: string }>) {
    setError(null);
    iniciarTransicion(async () => {
      const resultado = await cambio();
      if ("error" in resultado) setError(resultado.error);
    });
  }

  return (
    <div className="grid justify-items-end gap-2">
      <div className="flex flex-wrap justify-end gap-2">
        <select
          aria-label={`Rol de ${nombre}`}
          className="h-11 rounded-full border border-input bg-card px-4 text-sm"
          value={rol}
          disabled={pendiente}
          onChange={(e) => {
            const nuevo = e.target.value as Rol;
            ejecutar(() => cambiarRolUsuario({ id, rol: nuevo }));
          }}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {NOMBRE_ROL[r]}
            </option>
          ))}
        </select>
        <Button
          type="button"
          variant="outline"
          onClick={() => ejecutar(() => cambiarEstadoUsuario({ id, activo: !activo }))}
          disabled={pendiente}
          aria-label={`${accion} a ${nombre}`}
        >
          {accion}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
