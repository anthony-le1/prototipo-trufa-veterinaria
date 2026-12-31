import { expect, test } from "@playwright/test";
import { entrar } from "./ayuda";

// S4: recepción recibe, la visita avanza por las etapas y al estar lista se crea el aviso
test("tablero: recibir, avanzar hasta lista y entregar", async ({ page }) => {
  await entrar(page, "recepcion");
  await page.goto("/panel/tablero");

  const porLlegar = page.locator('section[aria-labelledby="por-llegar"] li').first();
  await expect(porLlegar).toBeVisible();
  const mascota = ((await porLlegar.innerText()).split("·")[1] ?? "").trim();
  expect(mascota).not.toBe("");
  await porLlegar.getByRole("button", { name: "Recibir" }).click();

  const tarjeta = (etapa: string) =>
    page
      .locator(`section[aria-labelledby="etapa-${etapa}"] article`)
      .filter({ has: page.getByText(mascota, { exact: true }) })
      .first();
  await expect(tarjeta("recibida")).toBeVisible();

  // Avanza hasta «Lista»: el baño no pasa por corte, el corte sí. Cada clic espera a que
  // la tarjeta cambie de botón antes del siguiente.
  const enCurso = page
    .locator("section[aria-labelledby^='etapa-'] article")
    .filter({ has: page.getByText(mascota, { exact: true }) })
    .first();
  for (let paso = 0; paso < 5; paso++) {
    const boton = enCurso.getByRole("button");
    const texto = (await boton.innerText()).trim();
    if (texto === "Entregar") break;
    await boton.click();
    // Mientras guarda, el botón muestra «…»; hay que esperar el de la etapa siguiente
    await expect(enCurso.getByRole("button")).not.toHaveText(texto);
    await expect(enCurso.getByRole("button")).not.toHaveText("…");
  }
  await expect(tarjeta("lista")).toBeVisible();
  // El aviso al dueño queda creado (sin WhatsApp conectado queda simulado o pendiente)
  await expect(
    tarjeta("lista")
      .getByText(/aviso|avisar|simulado|enviado/i)
      .first(),
  ).toBeVisible();

  await tarjeta("lista").getByRole("button", { name: "Entregar" }).click();
  await expect(tarjeta("entregada")).toBeVisible();
});
