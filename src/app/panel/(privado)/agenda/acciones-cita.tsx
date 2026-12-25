"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { EstadoCita } from "@/lib/citas";
import type { Rol } from "@/lib/roles";
import { cambiarEstado } from "./actions";

// Botones según el estado y el rol. La base vuelve a revisar el permiso de cada cambio.
export function AccionesCita({
  cita,
  estado,
  rol,
  esMia,
}: {
  cita: string;
  estado: EstadoCita;
  rol: Rol;
  esMia: boolean;
}) {
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState("");
  const [cancelando, setCancelando] = useState(false);
  const [motivo, setMotivo] = useState("");

  if (estado === "cancelada" || estado === "atendida") return null;
  const gestiona = rol === "recepcion" || rol === "gerencia";
  if (!gestiona && !esMia) return null;

  const cambiar = (nuevo: "confirmada" | "cancelada" | "no_asistio" | "atendida") =>
    iniciar(async () => {
      const r = await cambiarEstado({
        cita,
        estado: nuevo,
        motivo: nuevo === "cancelada" ? motivo : undefined,
      });
      setError(r.error ?? "");
      if (!r.error) setCancelando(false);
    });

  if (cancelando) {
    return (
      <form
        className="grid gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          cambiar("cancelada");
        }}
      >
        <label className="grid gap-1 text-sm">
          Motivo de la cancelación
          <input
            autoFocus
            required
            minLength={3}
            maxLength={200}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            className="h-11 rounded-full border border-input bg-card px-4"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="destructive" disabled={pendiente}>
            Cancelar cita
          </Button>
          <Button type="button" variant="ghost" onClick={() => setCancelando(false)}>
            Volver
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </form>
    );
  }

  return (
    <div className="grid gap-1">
      <div className="flex flex-wrap gap-2">
        {gestiona && estado === "pendiente" && (
          <Button disabled={pendiente} onClick={() => cambiar("confirmada")}>
            Confirmar
          </Button>
        )}
        <Button variant="outline" disabled={pendiente} onClick={() => cambiar("atendida")}>
          Atendida
        </Button>
        {estado !== "no_asistio" && (
          <Button variant="ghost" disabled={pendiente} onClick={() => cambiar("no_asistio")}>
            No vino
          </Button>
        )}
        {gestiona && (
          <Button variant="ghost" disabled={pendiente} onClick={() => setCancelando(true)}>
            Cancelar
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
