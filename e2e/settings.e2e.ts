import { test } from "@e2e-dev/web"
import { expect } from "e2e"

test("the panel speaks the chosen language, also after a reload", async ({
  app,
  browser,
  screen,
}) => {
  await app.open("/two")
  await screen.getByRole("button", { name: "Openotate" }).click()
  // The dev toolbar has a button with this name too.
  const panel = screen.getByRole("complementary", { name: "Notes" })
  await panel.getByRole("button", { name: "Settings" }).click()
  await screen.getByText("العربية", { exact: true }).click()
  await expect(screen.getByRole("complementary", { name: "الملاحظات" })).toBeVisible()
  await screen.getByText("Türkçe", { exact: true }).click()
  await expect(screen.getByRole("complementary", { name: "Notlar" })).toBeVisible()
  await browser.reload()
  await screen.getByRole("heading", { name: "Page two" }).click()
  await expect(screen.getByRole("textbox", { name: "Burada ne değişsin?" })).toBeVisible()
})
