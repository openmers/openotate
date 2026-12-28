import { readFileSync, writeFileSync } from "node:fs"
import { test } from "@e2e-dev/web"
import { expect } from "e2e"

const file = "playground/src/pages/style.astro"

test("a change in a style updates the page without a reload", async ({ app, browser, screen }) => {
  await app.open("/style")
  await expect(screen.getByRole("heading", { name: "Styled" })).toBeVisible()
  await browser.evaluate('document.title = "Not reloaded"')

  const code = readFileSync(file, "utf8")
  try {
    writeFileSync(file, code.replace("width: 100px", "width: 200px"))
    await expect.poll(() => browser.evaluate('document.querySelector("h1").offsetWidth')).toBe(200)
    await expect(browser).toHaveTitle("Not reloaded")
  } finally {
    writeFileSync(file, code)
  }
})
