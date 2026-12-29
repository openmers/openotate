import { readFileSync, writeFileSync } from "node:fs"
import { type Browser, test } from "@e2e-dev/web"
import { expect } from "e2e"

const file = "playground/src/components/Texts.tsx"
const read = () => readFileSync(file, "utf8")

/** Saves what is typed and waits for the page to have the new code: it would end the next typing. */
async function save(browser: Browser): Promise<void> {
  const loads =
    "performance.getEntriesByType('resource').filter((one) => /Texts\\.tsx\\?.*t=/.test(one.name)).length"
  const before = Number(await browser.evaluate(loads))
  await browser.keyboard.press("Enter")
  await expect.poll(async () => Number(await browser.evaluate(loads))).toBeGreaterThan(before)
}
const clicks = "document.querySelector('p').textContent"

test("a text typed on the page is written in the code", async ({ app, browser, screen }) => {
  await app.open("/texts")
  // Hydrated: a click counts.
  await expect
    .poll(async () => {
      await screen.getByRole("button", { name: "Order now" }).click()
      return browser.evaluate(clicks)
    })
    .not.toBe("Clicked 0 times")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("button", { name: "Edit text" }).click()

  const code = read()
  try {
    // In a button, where the space bar would press it.
    const clicked = await browser.evaluate(clicks)
    await screen.getByRole("button", { name: "Order now" }).click()
    await browser.keyboard.type(" or later")
    await save(browser)
    await expect.poll(read).toContain(">Order now or later</Button>")
    await expect(screen.getByRole("button", { name: "Order now or later" })).toBeVisible()
    expect(await browser.evaluate(clicks)).toBe(clicked)

    // Escape leaves it as it was.
    await screen.getByRole("heading", { name: "Small" }).click()
    await browser.keyboard.type("er")
    await browser.keyboard.press("Escape")
    await expect(screen.getByRole("heading", { name: "Small" })).toBeVisible()

    // From an array, so not in the element itself.
    await screen.getByRole("heading", { name: "Large" }).click()
    await browser.keyboard.type("st")
    await save(browser)
    await expect.poll(read).toContain('name: "Largest"')
    expect(read()).toContain('name: "Small"')

    // Twice in the code: the owner chooses.
    await browser.locator("main section:last-child a").click()
    await browser.keyboard.type(" it")
    await browser.keyboard.press("Enter")
    await screen.getByRole("button", { name: /Texts\.tsx:6:.*Largest/ }).click()
    await expect.poll(read).toContain('{ name: "Largest", action: "Pick it" }')
    expect(read()).toContain('{ name: "Small", action: "Pick" }')
    await app.screenshot("edited")
  } finally {
    writeFileSync(file, code)
  }
})

test("one of two changes is undone and the other stays", async ({ app, browser, screen }) => {
  await app.open("/texts")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("button", { name: "Edit text" }).click()
  const code = read()
  try {
    await screen.getByRole("heading", { name: "Small" }).click()
    await browser.keyboard.type("er")
    await save(browser)
    await expect.poll(read).toContain('name: "Smaller"')
    await screen.getByRole("heading", { name: "Large" }).click()
    await browser.keyboard.type("st")
    await save(browser)
    await expect.poll(read).toContain('name: "Largest"')

    await screen.getByRole("button", { name: "Changes" }).click()
    const change = screen.getByRole("list", { name: "Changes" }).getByRole("listitem").nth(1)
    // Its code folds away and back.
    const fold = change.getByRole("button", { name: /^You/ })
    await fold.click()
    await expect(change.getByText(/Smaller/)).toBeHidden()
    await fold.click()
    await change.getByRole("button", { name: "Undo" }).click()
    await expect(change).toContainText("Undone")
    expect(read()).toBe(code.replace('name: "Large"', 'name: "Largest"'))
    await expect(screen.getByRole("heading", { name: "Small", exact: true })).toBeVisible()
  } finally {
    writeFileSync(file, code)
  }
})

test("a text the code does not have becomes a note", async ({ app, browser, screen }) => {
  // A page of its own: other tests count the notes on theirs.
  await app.open("/texts")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("button", { name: "Edit text" }).click()
  // Hydrated: React does not put its own text back.
  await expect
    .poll(() => browser.evaluate("document.querySelector('astro-island[ssr]') === null"))
    .toBe(true)
  await browser.evaluate("document.querySelector('h2').firstChild.data = 'From a server'")
  await screen.getByRole("heading", { name: "From a server" }).click()
  await browser.keyboard.type(" far away")
  await browser.keyboard.press("Enter")
  await expect(
    screen.getByRole("button", {
      name: /Change the text "From a server" to "From a server far away"/,
    }),
  ).toBeVisible()
  await expect(screen.getByRole("heading", { name: "From a server" })).toBeVisible()
})
