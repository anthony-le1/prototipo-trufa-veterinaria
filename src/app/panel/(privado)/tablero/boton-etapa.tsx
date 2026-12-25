"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { ACCION_ETAPA, type Etapa } from "@/lib/visitas";
import { avanzarVisita, recibirMascota } from "./actions";

export function BotonEtapa({ visita, etapa }: { visita: string; etapa: Etapa }) {
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState("");
  return (
    <div className="grid gap-1">
      <Button
        className="w-full"
        disabled={pendiente}
        onClick={() =>
          iniciar(async () => {
            const r = await avanzarVisita({ visita, etapa });
            setError(r.error ?? "");
          })
        }
      >
        {pendiente ? "…" : ACCION_ETAPA[etapa]}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function BotonRecibir({ cita }: { cita: string }) {
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState("");
  return (
    <div className="grid gap-1">
      <Button
        variant="outline"
        disabled={pendiente}
        onClick={() =>
          iniciar(async () => {
            const r = await recibirMascota(cita);
            setError(r.error ?? "");
          })
        }
      >
        {pendiente ? "…" : "Recibir"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
