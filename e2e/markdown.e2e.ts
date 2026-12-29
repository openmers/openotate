import { readFileSync, writeFileSync } from "node:fs"
import { test } from "@e2e-dev/web"
import { expect } from "e2e"

const file = "playground/src/content/posts/coffee.md"
const read = () => readFileSync(file, "utf8")

test("a text of a post is written in its Markdown file", async ({ app, browser, screen }) => {
  await app.open("/post")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("button", { name: "Edit text" }).click()
  await app.screenshot("panel")
  const code = read()
  try {
    await screen.getByText("Weigh the beans", { exact: true }).click()
    await browser.keyboard.type(" *twice*")
    await browser.keyboard.press("Enter")
    await expect.poll(read).toContain("- Weigh the beans \\*twice\\*\n")
    await expect(screen.getByText("Weigh the beans *twice*", { exact: true })).toBeVisible()

    // From the frontmatter.
    await screen.getByRole("heading", { name: "Brewing at home" }).click()
    await browser.keyboard.type(": how")
    await browser.keyboard.press("Enter")
    await expect.poll(read).toContain('title: "Brewing at home: how"\n')
    await expect(screen.getByRole("heading", { name: "Brewing at home: how" })).toBeVisible()
  } finally {
    writeFileSync(file, code)
  }
})
