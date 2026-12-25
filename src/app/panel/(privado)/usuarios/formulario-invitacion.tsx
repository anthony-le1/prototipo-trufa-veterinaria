"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ALCANCE_ROL, NOMBRE_ROL, ROLES } from "@/lib/roles";
import { esquemaInvitacion, type DatosInvitacion } from "@/lib/schemas/usuarios";
import { invitarUsuario } from "./actions";

export function FormularioInvitacion() {
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<DatosInvitacion>({
    resolver: zodResolver(esquemaInvitacion),
    defaultValues: { nombre: "", correo: "", rol: "recepcion" },
  });
  const rol = useWatch({ control, name: "rol" });

  function alEnviar(datos: DatosInvitacion) {
    setErrorServidor(null);
    setAviso(null);
    iniciarTransicion(async () => {
      const resultado = await invitarUsuario(datos);
      if ("error" in resultado) {
        setErrorServidor(resultado.error);
        return;
      }
      setAviso(`Invitación enviada a ${datos.correo}.`);
      reset();
    });
  }

  const campos = [
    { id: "nombre", etiqueta: "Nombre", tipo: "text" },
    { id: "correo", etiqueta: "Correo", tipo: "email" },
  ] as const;

  return (
    <form onSubmit={handleSubmit(alEnviar)} method="post" className="grid gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        {campos.map(({ id, etiqueta, tipo }) => (
          <div key={id} className="grid gap-2">
            <Label htmlFor={id}>{etiqueta}</Label>
            <Input
              id={id}
              type={tipo}
              autoComplete="off"
              aria-invalid={!!errors[id]}
              aria-describedby={errors[id] ? `error-${id}` : undefined}
              {...register(id)}
            />
            {errors[id] && (
              <p id={`error-${id}`} className="text-sm text-destructive">
                {errors[id].message}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="rol">Rol</Label>
        <select
          id="rol"
          aria-describedby="alcance-rol"
          className="h-11 rounded-full border border-input bg-card px-4"
          {...register("rol")}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {NOMBRE_ROL[r]}
            </option>
          ))}
        </select>
        <p id="alcance-rol" className="text-sm text-muted-foreground">
          {ALCANCE_ROL[rol]}
        </p>
      </div>

      {errorServidor && (
        <p role="alert" className="text-sm text-destructive">
          {errorServidor}
        </p>
      )}
      {aviso && (
        <p role="status" className="text-sm">
          {aviso}
        </p>
      )}

      <Button type="submit" disabled={pendiente} className="justify-self-start">
        {pendiente ? "Enviando…" : "Invitar"}
      </Button>
    </form>
  );
}
