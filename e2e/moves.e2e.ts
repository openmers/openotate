import { readFileSync, writeFileSync } from "node:fs"
import { test } from "@e2e-dev/web"
import { expect } from "e2e"

// Not an `.astro` file: a change in one reloads the pages of the other tests as well.
const file = "playground/src/components/Moves.tsx"

test("the pin stays on its element when lines are added above it", async ({
  app,
  browser,
  screen,
}) => {
  await app.open("/moves")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await browser.locator("p.second").click()
  await screen.getByRole("textbox", { name: "What should change here?" }).fill("Link it")
  await screen.getByRole("button", { name: "Add note" }).click()
  const pin = screen.getByRole("button", { name: /Open: Link it/ })
  await expect(pin).toBeVisible()

  const code = readFileSync(file, "utf8")
  try {
    // One line more, and another tag: the line of the note now has the first paragraph.
    writeFileSync(
      file,
      code
        .replace("<main>", "<main>\n      <h1>New</h1>")
        .replace('<p className="second">Second</p>', '<a className="second" href="/">Second</a>'),
    )
    await expect(screen.getByRole("link", { name: "Second" })).toBeVisible()
    const offset = `(() => {
      const canvas = document.querySelector("astro-dev-toolbar").shadowRoot
        .querySelector('astro-dev-toolbar-app-canvas[data-app-id="openotate"]')
      const pin = canvas.shadowRoot.querySelector('[aria-label$="Link it"]')
      const link = document.querySelector("a.second")
      if (!pin || pin.hidden || !link) return null
      return Math.round(pin.getBoundingClientRect().top - link.getBoundingClientRect().top)
    })()`
    await expect.poll(() => browser.evaluate(offset)).toBe(-12)
  } finally {
    writeFileSync(file, code)
  }
})
