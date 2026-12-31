import { expect, test } from "@playwright/test";
import { entrar } from "./ayuda";

// E1: la veterinaria escribe y corrige su nota; recepción no ve las notas
test("nota de consulta: la escribe la veterinaria y recepción no la ve", async ({ page }) => {
  const motivo = `Revisión de prueba ${Date.now() % 100_000}`;
  await entrar(page, "veterinario");
  await page.goto("/panel/mascotas");
  await page.getByRole("link", { name: /Nala/ }).first().click();
  await page.waitForURL(/\/panel\/mascotas\/[0-9a-f-]{36}$/);
  const ficha = page.url();

  await page.getByText("Nueva nota de consulta").click();
  // Los campos de la nota nueva (las notas recientes tienen su propio formulario para corregir)
  await page.locator("#nueva-motivo").fill(motivo);
  await page.locator("#nueva-diagnostico").fill("Sano");
  await page.getByRole("button", { name: "Guardar nota" }).click();
  await expect(page.getByText("Nota de consulta guardada.")).toBeVisible();
  const nota = page.locator("section[aria-labelledby='titulo-consultas'] li", { hasText: motivo });
  await expect(nota).toBeVisible();

  await nota.getByText("Corregir nota").click();
  await nota.getByLabel("Diagnóstico (opcional)").fill("Sano, control en un año");
  await nota.getByRole("button", { name: "Guardar corrección" }).click();
  await expect(nota.getByText("Nota corregida.")).toBeVisible();
  await expect(nota.getByText("corregida", { exact: false }).first()).toBeVisible();

  await entrar(page, "recepcion");
  await page.goto(ficha);
  await expect(page.getByRole("heading", { name: "Vacunas y desparasitación" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Notas de consulta" })).toHaveCount(0);
  await expect(page.getByText(motivo)).toHaveCount(0);
});
