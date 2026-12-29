import { test } from "@e2e-dev/web"
import { expect } from "e2e"

test("the toolbar is still open after a reload, and closed when it was closed", async ({
  app,
  browser,
  screen,
}) => {
  await app.open("/two")
  const panel = screen.getByRole("complementary", { name: "Notes" })
  await screen.getByRole("button", { name: "Openotate" }).click()
  await expect(panel).toBeVisible()
  await browser.reload()
  await expect(panel).toBeVisible()
  await screen.getByRole("button", { name: "Openotate" }).click()
  await expect(panel).toBeHidden()
  await browser.reload()
  await expect(screen.getByRole("button", { name: "Openotate" })).toBeVisible()
  await expect(panel).toBeHidden()
})

test("the panel says so when no editor opens", async ({ app, screen }) => {
  await app.open("/two")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("heading", { name: "Page two" }).click()
  await screen.getByRole("textbox", { name: "What should change here?" }).fill("Smaller")
  await screen.getByRole("button", { name: "Add note" }).click()
  await screen.getByRole("button", { name: /^src\/pages\/two\.astro:/ }).click()
  await expect(screen.getByRole("alert")).toContainText("Could not open src/pages/two.astro")
})
