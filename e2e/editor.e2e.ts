import { test } from "@e2e-dev/web"
import { expect } from "e2e"

test("a component dropped on the site in the editor becomes a note", async ({
  app,
  browser,
  screen,
}) => {
  await app.open("/texts")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen
    .getByRole("complementary", { name: "Notes" })
    .getByRole("button", { name: "Settings" })
    .click()
  await screen.getByRole("checkbox", { name: "AI editor" }).click()
  await expect(screen.getByRole("main", { name: "AI editor" })).toBeVisible()
  // The components themselves come from another site, so the drag starts here.
  const drop = () =>
    browser.evaluate(() => {
      const canvas = document
        .querySelector("astro-dev-toolbar")
        ?.shadowRoot?.querySelector('astro-dev-toolbar-app-canvas[data-app-id="openotate"]')
      const frame = canvas?.shadowRoot?.querySelector("iframe")
      const page = frame?.contentDocument
      const heading = page?.querySelector("h1, h2, h3")
      const ready = page?.querySelector("astro-dev-toolbar")
      if (!frame?.contentWindow || !heading || !ready) return false
      const { left, bottom } = heading.getBoundingClientRect()
      const dataTransfer = new DataTransfer()
      dataTransfer.setData(
        "application/x-openotate-component",
        JSON.stringify({ library: "shadcn", name: "accordion" }),
      )
      const init = { clientX: left + 2, clientY: bottom - 2, bubbles: true, cancelable: true }
      return !heading.dispatchEvent(new DragEvent("drop", { ...init, dataTransfer }))
    })
  await expect.poll(drop).toBe(true)
  const card = screen
    .getByRole("complementary", { name: "Notes" })
    .getByRole("listitem")
    .filter({ hasText: "accordion component of shadcn/ui right after this element" })
  await expect(card).toBeVisible()
  await screen.getByRole("button", { name: "Leave the editor" }).click()
  await expect(screen.getByRole("main", { name: "AI editor" })).toBeHidden()
})
