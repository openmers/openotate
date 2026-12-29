import { readFileSync, writeFileSync } from "node:fs"
import { type Browser, test } from "@e2e-dev/web"
import { expect } from "e2e"

// A change in the content reloads every page, so these run after the tests of the other files.
const tags = ["reloads"]
const posts = "playground/src/content/posts"

/** Saves the text being typed and waits for the page that has it from the file. */
async function save(browser: Browser): Promise<void> {
  await browser.evaluate("window.old = true")
  await browser.keyboard.press("Enter")
  const isNew = "window.old === undefined && document.readyState === 'complete'"
  // The page can go away while it is asked.
  await expect.poll(() => browser.evaluate(isNew).catch(() => false)).toBe(true)
}

test("a text of a post is written in its Markdown file", { tags }, async ({
  app,
  browser,
  screen,
}) => {
  await app.open("/post")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("button", { name: "Edit text" }).click()
  const file = `${posts}/coffee.md`
  const read = () => readFileSync(file, "utf8")
  const code = read()
  try {
    await screen.getByText("Weigh the beans", { exact: true }).click()
    await browser.keyboard.type(" *twice*")
    await save(browser)
    await expect.poll(read).toContain("- Weigh the beans \\*twice\\*\n")
    await expect(screen.getByText("Weigh the beans *twice*", { exact: true })).toBeVisible()

    // From the frontmatter.
    await screen.getByRole("heading", { name: "Brewing at home" }).click()
    await browser.keyboard.type(": how")
    await save(browser)
    await expect.poll(read).toContain('title: "Brewing at home: how"\n')
    await expect(screen.getByRole("heading", { name: "Brewing at home: how" })).toBeVisible()
  } finally {
    writeFileSync(file, code)
  }
})

test("a text of a component in a post is written in its MDX file", { tags }, async ({
  app,
  browser,
  screen,
}) => {
  await app.open("/tea")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("button", { name: "Edit text" }).click()
  const file = `${posts}/tea.mdx`
  const read = () => readFileSync(file, "utf8")
  const code = read()
  try {
    await screen.getByRole("heading", { name: "Green tea" }).click()
    await browser.keyboard.type(" {iced} & sweet")
    await save(browser)
    await expect.poll(read).toContain('<Card title={"Green tea {iced} & sweet"}>')
    await expect(screen.getByRole("heading", { name: "Green tea {iced} & sweet" })).toBeVisible()

    await screen.getByText("Cooler water is better.", { exact: true }).click()
    await browser.keyboard.type(" {80} <b>")
    await save(browser)
    await expect.poll(read).toContain("Cooler water is better. \\{80\\} \\<b\\>\n")
    await expect(
      screen.getByText("Cooler water is better. {80} <b>", { exact: true }),
    ).toBeVisible()
  } finally {
    writeFileSync(file, code)
  }
})
