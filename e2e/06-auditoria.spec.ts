import { expect, test } from "@playwright/test";
import { codigoTotp, entrar } from "./ayuda";

// S1 y E2: gerencia activa el segundo factor y revisa la auditoría.
// Necesita la base recién creada: la cuenta de gerencia todavía no tiene segundo factor.
test("gerencia activa el segundo factor y ve la auditoría", async ({ page }) => {
  await entrar(page, "gerencia");
  await expect(page).toHaveURL(/\/panel\/verificacion/);
  const generar = page.getByRole("button", { name: "Generar código QR" });
  test.skip(
    !(await generar.isVisible()),
    "La gerencia ya tiene segundo factor: corre `npx supabase db reset` y `npm run configurar:local`",
  );
  await generar.click();
  const clave = (await page.getByText(/^[A-Z2-7]{16,}$/).innerText()).trim();
  // Si el código está por cambiar, espera al siguiente
  if (30 - (Math.floor(Date.now() / 1000) % 30) < 4) await page.waitForTimeout(5_000);
  await page.getByLabel("Código de 6 números").fill(codigoTotp(clave));
  await page.getByRole("button", { name: "Verificar" }).click();
  await expect(page).not.toHaveURL(/\/panel\/verificacion/);

  await page.getByRole("link", { name: "Auditoría" }).click();
  await expect(page.getByRole("heading", { name: "Auditoría", level: 1 })).toBeVisible();
  const filas = page.locator("tbody tr");
  await expect(filas.filter({ hasText: "Activó el segundo factor" }).first()).toContainText(
    "Gerencia Demo",
  );
  // La nota de consulta de la prueba anterior aparece sin su texto clínico
  await page.getByLabel("Qué").selectOption({ label: "Notas de consulta" });
  await page.getByRole("button", { name: "Filtrar" }).click();
  await expect(filas.filter({ hasText: "Veterinaria Demo" }).first()).toBeVisible();
  await expect(page.getByText("Sano, control en un año")).toHaveCount(0);
});
