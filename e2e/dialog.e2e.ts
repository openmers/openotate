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

test("the toolbar works on a modal <dialog> of the browser, and after it", async ({
  app,
  browser,
  screen,
}) => {
  await app.open("/native")
  const openotate = screen.getByRole("button", { name: "Openotate" })
  await expect(openotate).toBeVisible()
  await screen.getByRole("button", { name: "Open", exact: true }).click()
  const title = screen.getByRole("heading", { name: "Offer" })
  await expect(title).toBeVisible()

  await openotate.click()
  await title.click()
  await screen.getByRole("textbox", { name: "What should change here?" }).fill("Shout")
  await screen.getByRole("button", { name: "Add note" }).click()
  const pin = screen.getByRole("button", { name: /Open: Shout/ })
  await expect(pin).toBeVisible()
  await expect(title).toBeVisible()
  const offset = `(() => {
    const pin = document.querySelector("astro-dev-toolbar").shadowRoot
      .querySelector('astro-dev-toolbar-app-canvas[data-app-id="openotate"]')
      .shadowRoot.querySelector('[aria-label$="Shout"]').getBoundingClientRect()
    const title = document.querySelector("h2").getBoundingClientRect()
    return [Math.round(pin.left - title.right), Math.round(pin.top - title.top)].join()
  })()`
  await expect.poll(() => browser.evaluate(offset)).toBe("-12,-12")

  // Escape gives up the note, not the dialog of the page.
  await title.click()
  await screen.getByRole("textbox", { name: "What should change here?" }).press("Escape")
  await expect(screen.getByRole("region", { name: "New note" })).toBeHidden()
  await expect(title).toBeVisible()

  await browser.evaluate('document.querySelector("dialog").remove()')
  if (!(await screen.getByRole("complementary", { name: "Notes" }).isVisible()))
    await openotate.click()
  await expect(screen.getByRole("complementary", { name: "Notes" })).toBeVisible()
})
