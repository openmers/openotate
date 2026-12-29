import { test } from "@e2e-dev/web"
import { expect } from "e2e"

test("a note can be written on an open dialog, which stays open", async ({ app, browser }) => {
  await app.open("/dialog")
  // Not by its name: the dev toolbar has a "Settings" button too. `ssr` goes once it can be used.
  await browser.locator("astro-island:not([ssr]) button").click()
  const title = browser.locator('[role="dialog"] h2')
  await expect(title).toBeVisible()
  // The dialog hides the toolbar from assistive technology, so its button is found by id.
  await browser.locator('[data-app-id="openotate"]').first().click()
  await title.click()
  const field = browser.locator('section[aria-label="New note"] textarea')
  await expect(field).toBeFocused()
  await field.pressSequentially("Shorter")
  await expect(field).toHaveValue("Shorter")
  // A real click, so it fails when the dialog's overlay lies over the toolbar.
  await browser.locator('section[aria-label="New note"] button[type="submit"]').click()
  await expect(browser.locator('button[aria-label="Note 1, Open: Shorter"]')).toBeVisible()
  await expect(title).toBeVisible()
})
