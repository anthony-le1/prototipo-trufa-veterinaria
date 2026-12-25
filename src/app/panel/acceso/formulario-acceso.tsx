"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Turnstile } from "@marsidev/react-turnstile";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { esquemaAcceso, type DatosAcceso } from "@/lib/schemas/acceso";
import { iniciarSesion } from "./actions";

export function FormularioAcceso() {
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();
  const [intentoCaptcha, setIntentoCaptcha] = useState(0);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<DatosAcceso>({
    resolver: zodResolver(esquemaAcceso),
    defaultValues: { tokenCaptcha: "" },
  });

  function alEnviar(datos: DatosAcceso) {
    setErrorServidor(null);
    iniciarTransicion(async () => {
      const resultado = await iniciarSesion(datos);
      if (resultado?.error) {
        setErrorServidor(resultado.error);
        // El token de Turnstile sirve una sola vez: hay que pedir otro
        setValue("tokenCaptcha", "");
        setIntentoCaptcha((n) => n + 1);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit(alEnviar)} method="post" className="grid gap-4" noValidate>
      <div className="grid gap-2">
        <Label htmlFor="correo">Correo</Label>
        <Input
          id="correo"
          type="email"
          autoComplete="username"
          aria-invalid={!!errors.correo}
          aria-describedby={errors.correo ? "error-correo" : undefined}
          {...register("correo")}
        />
        {errors.correo && (
          <p id="error-correo" className="text-sm text-destructive">
            {errors.correo.message}
          </p>
        )}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="contrasena">Contraseña</Label>
        <Input
          id="contrasena"
          type="password"
          autoComplete="current-password"
          aria-invalid={!!errors.contrasena}
          aria-describedby={errors.contrasena ? "error-contrasena" : undefined}
          {...register("contrasena")}
        />
        {errors.contrasena && (
          <p id="error-contrasena" className="text-sm text-destructive">
            {errors.contrasena.message}
          </p>
        )}
      </div>

      <div className="grid gap-2">
        <Turnstile
          key={intentoCaptcha}
          siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!}
          options={{ language: "es" }}
          onSuccess={(token) => setValue("tokenCaptcha", token, { shouldValidate: true })}
          onExpire={() => setValue("tokenCaptcha", "")}
          onError={() => setValue("tokenCaptcha", "")}
        />
        {errors.tokenCaptcha && (
          <p className="text-sm text-destructive">{errors.tokenCaptcha.message}</p>
        )}
      </div>

      {errorServidor && (
        <p role="alert" className="text-sm text-destructive">
          {errorServidor}
        </p>
      )}

      <Button type="submit" disabled={pendiente}>
        {pendiente ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
