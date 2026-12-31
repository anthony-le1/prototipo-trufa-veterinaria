import { expect, test } from "@playwright/test";
import { entrar } from "./ayuda";

// S6: una emergencia por WhatsApp llega a una persona: franja roja en todo el panel
test("emergencia en el simulador pone la franja roja", async ({ page }) => {
  await entrar(page, "recepcion");
  await page.goto("/panel/conversaciones/probar");
  await page.getByLabel("Escribe como").selectOption({ label: "Número nuevo sin registrar" });
  await page.getByLabel("Mensaje del cliente").fill("Emergencia, mi perro comió veneno");
  await page.getByRole("button", { name: "Enviar al asistente" }).click();

  // El asistente da el teléfono y deja de responder
  await expect(page.getByLabel("Mensaje del cliente")).toHaveValue("");
  await expect(page.getByText(/Si es una emergencia, llama ahora/).first()).toBeVisible();
  await page.goto("/panel/agenda");
  await expect(page.getByRole("alert").filter({ hasText: /emergencia/ })).toBeVisible();

  // Recepción la atiende desde la bandeja
  await page
    .getByRole("alert")
    .filter({ hasText: /emergencia/ })
    .click();
  await expect(page).toHaveURL(/\/panel\/conversaciones/);
});
