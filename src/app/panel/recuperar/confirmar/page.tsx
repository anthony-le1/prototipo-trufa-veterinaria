import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PantallaAcceso } from "@/components/panel/pantalla-acceso";
import { Button } from "@/components/ui/button";
import { confirmarEnlace } from "./actions";

export const metadata: Metadata = { title: "Confirmar cambio de contraseña" };

// El token se usa al pulsar el botón (POST), no al abrir el enlace: los escáneres de correo
// abren los enlaces solos y gastarían un token de un solo uso.
export default async function ConfirmarPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string }>;
}) {
  const { token_hash: tokenHash, type } = await searchParams;
  if (!tokenHash) redirect("/panel/recuperar?motivo=enlace");

  const esInvitacion = type === "invite";

  return (
    <PantallaAcceso
      titulo={esInvitacion ? "Activar cuenta" : "Cambiar contraseña"}
      descripcion={
        esInvitacion
          ? "Continúa para crear tu contraseña."
          : "Confirma que quieres crear una contraseña nueva."
      }
    >
      <form action={confirmarEnlace} className="grid">
        <input type="hidden" name="token_hash" value={tokenHash} />
        <input type="hidden" name="type" value={esInvitacion ? "invite" : "recovery"} />
        <Button type="submit">Continuar</Button>
      </form>
    </PantallaAcceso>
  );
}
