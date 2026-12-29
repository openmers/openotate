import { readFileSync, writeFileSync } from "node:fs"
import { test } from "@e2e-dev/web"
import { expect } from "e2e"

const file = "playground/src/components/Texts.tsx"
const read = () => readFileSync(file, "utf8")

// Apart from the other test that changes this file.
test("one of two changes is undone and the other stays", { tags: ["reloads"] }, async ({
  app,
  browser,
  screen,
}) => {
  await app.open("/texts")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("button", { name: "Edit text" }).click()
  const code = read()
  try {
    await screen.getByRole("heading", { name: "Small" }).click()
    await browser.keyboard.type("er")
    await browser.keyboard.press("Enter")
    await expect.poll(read).toContain('name: "Smaller"')
    await screen.getByRole("heading", { name: "Large" }).click()
    await browser.keyboard.type("st")
    await browser.keyboard.press("Enter")
    await expect.poll(read).toContain('name: "Largest"')

    await screen.getByRole("button", { name: "Changes" }).click()
    const change = screen
      .getByRole("list", { name: "Changes" })
      .getByRole("listitem")
      .filter({ hasText: "Smaller" })
    await change.getByRole("button", { name: "Undo" }).click()
    await expect(change).toContainText("Undone")
    expect(read()).toBe(code.replace('name: "Large"', 'name: "Largest"'))
    await expect(screen.getByRole("heading", { name: "Small", exact: true })).toBeVisible()
  } finally {
    writeFileSync(file, code)
  }
})
