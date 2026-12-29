import { readFileSync, writeFileSync } from "node:fs"
import { type Browser, test } from "@e2e-dev/web"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js"
import { expect } from "e2e"

// A change in the content reloads every page, so these run after the tests of the other files.
const tags = ["reloads"]
const posts = "playground/src/content/posts"

/** Waits until all is loaded again: one change of the content can do that twice. */
const settle = (browser: Browser) =>
  expect.poll(() => browser.evaluate("performance.now() > 1500").catch(() => false)).toBe(true)

/** Waits for the page to load again because of what `change` does. */
async function reloadAfter(browser: Browser, change: () => unknown): Promise<void> {
  await browser.evaluate("window.old = true")
  await change()
  const isNew = "window.old === undefined && document.readyState === 'complete'"
  // The page can go away while it is asked.
  await expect.poll(() => browser.evaluate(isNew).catch(() => false)).toBe(true)
  await settle(browser)
}
const save = (browser: Browser) => reloadAfter(browser, () => browser.keyboard.press("Enter"))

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
    // Else the page of the next test loads again while it types.
    await reloadAfter(browser, () => writeFileSync(file, code))
  } finally {
    if (read() !== code) writeFileSync(file, code)
  }
})

test("the page waits with loading again until a text is typed", { tags }, async ({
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
  const isOld = () => browser.evaluate("window.old === true")
  try {
    await browser.evaluate("window.old = true")
    await screen.getByText("Weigh the beans", { exact: true }).click()
    await browser.keyboard.type(" now")
    writeFileSync(file, code.replace("Brewing at home", "Brewing outside"))
    // A page that does not wait is loaded again well within this time.
    await new Promise((resolve) => setTimeout(resolve, 2000))
    expect(await isOld()).toBe(true)
    await browser.keyboard.type(" and then")
    await browser.keyboard.press("Enter")
    await expect.poll(read).toContain("- Weigh the beans now and then\n")
    await expect(screen.getByRole("heading", { name: "Brewing outside" })).toBeVisible()

    // Given up: what was held back comes at once.
    await settle(browser)
    await browser.evaluate("window.old = true")
    await screen.getByText("Weigh the beans now and then", { exact: true }).click()
    writeFileSync(file, code)
    await new Promise((resolve) => setTimeout(resolve, 2000))
    expect(await isOld()).toBe(true)
    await browser.keyboard.press("Escape")
    await expect(screen.getByRole("heading", { name: "Brewing at home" })).toBeVisible()
    await settle(browser)
  } finally {
    if (read() !== code) writeFileSync(file, code)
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
    // Else the page of the next test loads again while it types.
    await reloadAfter(browser, () => writeFileSync(file, code))
  } finally {
    if (read() !== code) writeFileSync(file, code)
  }
})

test("the page comes back after an agent changed the schema before the posts", {
  tags,
}, async ({ app, browser, screen }) => {
  await app.open("/post")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("heading", { name: "Brewing at home" }).click()
  await screen.getByRole("textbox", { name: "What should change here?" }).fill("Add the minutes")
  await screen.getByRole("button", { name: "Add note" }).click()
  await expect(screen.getByRole("listitem").filter({ hasText: "Add the minutes" })).toBeVisible()

  const page = await browser.evaluate(() => location.href)
  const status = async () => (await fetch(page)).status
  const agent = new Client({ name: "e2e", version: "1" })
  await agent.connect(new StreamableHTTPClientTransport(new URL("/__openotate/mcp", page)))
  const { content } = await agent.callTool({ name: "list", arguments: {} })
  const notes: { id: string; comment: string }[] = JSON.parse(
    (content as [{ text: string }])[0].text,
  )
  const id = notes.find(({ comment }) => comment === "Add the minutes")?.id

  const files = ["playground/src/content.config.ts", `${posts}/coffee.md`, `${posts}/tea.mdx`]
  const before = files.map((file) => readFileSync(file, "utf8"))
  const [config = "", ...entries] = before
  try {
    await agent.callTool({ name: "acknowledge", arguments: { id } })
    writeFileSync(files[0] ?? "", config.replace("title:", "minutes: z.number(), title:"))
    await expect.poll(status).toBe(500)
    for (const [index, entry] of entries.entries()) {
      writeFileSync(files[index + 1] ?? "", entry.replace("---\n", "---\nminutes: 5\n"))
    }
    await agent.callTool({ name: "feedback", arguments: { id, text: "Added" } })
    await expect.poll(status).toBe(200)
  } finally {
    await agent.close()
    for (const [index, code] of before.entries()) writeFileSync(files[index] ?? "", code)
  }
})
