import { test } from "@e2e-dev/web"
import { expect } from "e2e"

test("a note can be written on an open dialog, which stays open", async ({
  app,
  browser,
  screen,
}) => {
  await app.open("/dialog")
  await screen.getByRole("button", { name: "Settings" }).click()
  const title = browser.locator('[role="dialog"] h2')
  await expect(title).toBeVisible()
  // The dialog hides the toolbar from assistive technology, so its button is found by id.
  await browser.locator('[data-app-id="openotate"]').first().click()
  await title.click()
  const field = browser.locator('section[aria-label="New note"] textarea')
  await expect(field).toBeFocused()
  await field.pressSequentially("Shorter")
  await expect(field).toHaveValue("Shorter")
  await expect(title).toBeVisible()
})
