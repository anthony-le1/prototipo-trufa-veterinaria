import { expect, test } from "@playwright/test";
import { entrar } from "./ayuda";

// S5: el enlace del carnet abre sin datos del dueño y deja de abrir al revocarlo
test("carnet: enlace abre y revocado deja de abrir", async ({ page, browser }) => {
  await entrar(page, "recepcion");
  await page.goto("/panel/mascotas");
  await page.getByRole("link", { name: /Nala/ }).first().click();

  await page.getByRole("button", { name: /^Crear enlace/ }).click();
  const enlace = await page.getByLabel("Enlace para el dueño").inputValue();
  expect(enlace).toMatch(/\/carnet\/[A-Za-z0-9_-]{43}$/);
  const ruta = new URL(enlace).pathname;

  // El dueño lo abre en otro navegador, sin sesión
  const dueno = await browser.newContext();
  const carnet = await dueno.newPage();
  await carnet.goto(ruta);
  await expect(carnet.getByRole("heading", { name: /Nala/ }).first()).toBeVisible();
  await expect(carnet.getByText("Séxtuple")).toBeVisible();
  await expect(carnet.getByText("Carla")).toHaveCount(0);

  await page.getByRole("button", { name: "Revocar enlace" }).click();
  await expect(page.getByText("Enlace revocado: ya no abre.")).toBeVisible();
  await carnet.reload();
  await expect(carnet.getByText("Enlace no disponible")).toBeVisible();
  await dueno.close();
});
