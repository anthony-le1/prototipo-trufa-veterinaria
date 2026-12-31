import { createHmac } from "node:crypto";
import { expect, type Page } from "@playwright/test";

// Cuentas FICTICIAS del seed (supabase/seed.sql)
export const CONTRASENA = "Demo12345!";
export const CORREO = {
  gerencia: "gerencia@trufa-demo.test",
  recepcion: "recepcion@trufa-demo.test",
  peluquero: "peluquero@trufa-demo.test",
  veterinario: "veterinario@trufa-demo.test",
} as const;

export async function entrar(page: Page, rol: keyof typeof CORREO) {
  await page.context().clearCookies();
  await page.goto("/panel/acceso");
  await page.getByLabel("Correo").fill(CORREO[rol]);
  await page.getByLabel("Contraseña").fill(CONTRASENA);
  // Turnstile con la clave de prueba aprueba solo, pero tarda unos segundos
  await page.waitForFunction(
    () =>
      (document.querySelector('input[name="cf-turnstile-response"]') as HTMLInputElement | null)
        ?.value,
    undefined,
    { timeout: 30_000 },
  );
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).not.toHaveURL(/\/panel\/acceso/, { timeout: 30_000 });
}

// Código TOTP (RFC 6238) a partir de la clave en base32 que muestra la pantalla
export function codigoTotp(clave: string, instante = Date.now()) {
  const alfabeto = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const c of clave.replace(/=+$/, ""))
    bits += alfabeto.indexOf(c).toString(2).padStart(5, "0");
  const bytes = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const contador = Buffer.alloc(8);
  contador.writeBigUInt64BE(BigInt(Math.floor(instante / 30_000)));
  const h = createHmac("sha1", bytes).update(contador).digest();
  const o = h[h.length - 1] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
