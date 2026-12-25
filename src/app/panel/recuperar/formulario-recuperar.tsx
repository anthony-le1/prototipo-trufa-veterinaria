"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Turnstile } from "@marsidev/react-turnstile";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { esquemaRecuperacion, type DatosRecuperacion } from "@/lib/schemas/recuperacion";
import { solicitarRecuperacion } from "./actions";

export function FormularioRecuperar() {
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);
  const [pendiente, iniciarTransicion] = useTransition();
  const [intentoCaptcha, setIntentoCaptcha] = useState(0);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<DatosRecuperacion>({
    resolver: zodResolver(esquemaRecuperacion),
    defaultValues: { tokenCaptcha: "" },
  });

  function alEnviar(datos: DatosRecuperacion) {
    setErrorServidor(null);
    iniciarTransicion(async () => {
      const resultado = await solicitarRecuperacion(datos);
      if ("enviado" in resultado) {
        setEnviado(true);
        return;
      }
      setErrorServidor(resultado.error);
      setValue("tokenCaptcha", "");
      setIntentoCaptcha((n) => n + 1);
    });
  }

  if (enviado) {
    return (
      <p role="status" className="text-sm">
        Si ese correo tiene una cuenta, te enviamos un enlace para cambiar la contraseña. Vence en 1
        hora. Revisa también la carpeta de spam.
      </p>
    );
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
        {pendiente ? "Enviando…" : "Enviar enlace"}
      </Button>
    </form>
  );
}
