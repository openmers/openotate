import { test } from "@e2e-dev/web"
import { expect } from "e2e"

test("pins follow a view transition to another page and back", async ({ app, screen }) => {
  await app.open("/one")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("heading", { name: "Page one" }).click()
  await screen.getByRole("textbox", { name: "What should change here?" }).fill("Bigger title")
  await screen.getByRole("button", { name: "Add note" }).click()
  const pin = screen.getByRole("button", { name: /^Note 1, Open: Bigger title/ })
  await expect(pin).toBeVisible()

  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("link", { name: "To two" }).click()
  await expect(screen.getByRole("heading", { name: "Page two" })).toBeVisible()
  await screen.getByRole("button", { name: "Openotate" }).click()
  await expect(pin).toBeHidden()
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("link", { name: "To one" }).click()
  await screen.getByRole("button", { name: "Openotate" }).click()
  await expect(pin).toBeVisible()
})
