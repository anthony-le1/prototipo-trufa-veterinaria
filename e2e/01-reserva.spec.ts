import { expect, test } from "@playwright/test";
import { entrar } from "./ayuda";

// S3: el dueño reserva sin cuenta y la cita llega a la agenda como «Por confirmar»
test("reserva en línea llega a la agenda", async ({ page }) => {
  const mascota = `Prueba${Date.now() % 100_000}`;
  // Celular ficticio y distinto en cada corrida (límite de 3 reservas por celular al día)
  const celular = `0990000${String(Date.now() % 1000).padStart(3, "0")}`;

  await page.goto("/reservar");
  await page.locator("label", { hasText: /^Baño$/ }).click();

  // El primer día con horarios libres
  const dias = page.locator('input[name="fecha"]');
  let fecha = "";
  for (let i = 0; i < (await dias.count()); i++) {
    await dias.nth(i).check({ force: true });
    await expect(page.getByText("Buscando horarios…")).toHaveCount(0);
    if ((await page.locator('input[name="inicio"]').count()) > 0) {
      fecha = (await dias.nth(i).getAttribute("aria-label")) ?? "";
      break;
    }
  }
  expect(fecha, "No hay horarios libres en los próximos días").not.toBe("");
  await page.locator('input[name="inicio"]').first().check({ force: true });

  await page.getByLabel("Tu nombre", { exact: true }).fill("Cliente Ficticio");
  await page.getByLabel("Celular (WhatsApp)").fill(celular);
  await page.getByLabel("Nombre de tu mascota").fill(mascota);
  await page.getByRole("checkbox", { name: /aviso de privacidad/ }).check();
  await page.getByRole("button", { name: /^Reservar a las/ }).click();
  await expect(page.getByText("¡Listo! Tu turno quedó apartado")).toBeVisible();

  // Recepción la ve en la agenda de ese día
  await entrar(page, "recepcion");
  await page.goto("/panel/mascotas");
  await page
    .getByRole("link", { name: new RegExp(mascota) })
    .first()
    .click();
  await expect(page.getByText("Por confirmar").first()).toBeVisible();
});
