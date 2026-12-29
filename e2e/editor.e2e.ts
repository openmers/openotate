import { readFileSync, writeFileSync } from "node:fs"
import { test } from "@e2e-dev/web"
import { expect } from "e2e"

// The editor loads each page twice; next to it the tests that click at once are too early.
const tags = ["editor"]

test("a component dropped on the site in the editor becomes a note", { tags }, async ({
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

test("an element chosen from the layers gets a note", { tags }, async ({
  app,
  browser,
  screen,
}) => {
  await app.open("/layers")
  await screen.getByRole("button", { name: "Openotate" }).click()
  const panel = screen.getByRole("complementary", { name: "Notes" })
  await panel.getByRole("button", { name: "Settings" }).click()
  await screen.getByRole("checkbox", { name: "AI editor" }).click()
  await screen.getByRole("button", { name: "Layers", exact: true }).click()
  const layers = screen.getByRole("complementary", { name: "Layers" })
  await layers.getByRole("button", { name: "button Choose me" }).click()
  const site = browser.frameLocator("iframe[name=openotate-site]")
  await site.getByRole("textbox", { name: "What should change here?" }).fill("Make it round")
  await site.getByRole("button", { name: "Add note" }).click()

  await screen.getByRole("button", { name: "Notes", exact: true }).click()
  const card = panel.getByRole("listitem").filter({ hasText: "Make it round" })
  await expect(card).toContainText("src/components/Layers.tsx:6:")

  // A note opened from its pin does not pull the list back when the owner scrolls away from it.
  await site.getByRole("button", { name: /Make it round/ }).click()
  const scrolled = await browser.evaluate(async () => {
    const canvas = document
      .querySelector("astro-dev-toolbar")
      ?.shadowRoot?.querySelector('astro-dev-toolbar-app-canvas[data-app-id="openotate"]')
    const list = canvas?.shadowRoot?.querySelector<HTMLElement>("aside ul")
    if (!list) throw new Error("No list")
    while (!list.querySelector("li.bg-card")) await new Promise(requestAnimationFrame)
    // The padding of the list itself would make it taller than the window.
    const filler = document.createElement("li")
    filler.style.height = "3000px"
    list.append(filler)
    list.scrollTop = 2000
    await new Promise((done) => setTimeout(done, 300))
    const top = list.scrollTop
    filler.remove()
    return top
  })
  expect(scrolled).toBe(2000)

  // Folded away, only what the note says stays.
  const fold = card.getByRole("button", { name: /Open/ })
  await fold.click()
  await expect(card.getByRole("button", { name: "Reply" })).toBeHidden()
  await expect(card).toContainText("Make it round")
  await fold.click()
  await expect(card.getByRole("button", { name: "Reply" })).toBeVisible()
})

test("a color of the theme is changed in the style sheet and undone", { tags }, async ({
  app,
  browser,
  screen,
}) => {
  const file = "playground/src/global.css"
  const read = () => readFileSync(file, "utf8")
  await app.open("/layers")
  await screen.getByRole("button", { name: "Openotate" }).click()
  const panel = screen.getByRole("complementary", { name: "Notes" })
  await panel.getByRole("button", { name: "Settings" }).click()
  await screen.getByRole("checkbox", { name: "AI editor" }).click()
  await screen.getByRole("button", { name: "Theme", exact: true }).click()
  const theme = screen.getByRole("complementary", { name: "Theme" })
  await theme.getByText("primary", { exact: true }).click()

  const code = read()
  try {
    const field = theme.getByRole("textbox", { name: ":root" })
    await expect(field).toHaveValue("oklch(0.205 0 0)")
    // The window to pick a color is the browser's own, so the choice is made here.
    await browser.evaluate(() => {
      const canvas = document
        .querySelector("astro-dev-toolbar")
        ?.shadowRoot?.querySelector('astro-dev-toolbar-app-canvas[data-app-id="openotate"]')
      const input = canvas?.shadowRoot?.querySelector<HTMLInputElement>("input[type=color]")
      if (!input) throw new Error("No color")
      input.value = "#aa2255"
      return input.dispatchEvent(new Event("change", { bubbles: true }))
    })
    await expect.poll(read).toContain("--primary: oklch(0.492 0.174 4.3);")
    await expect(field).toHaveValue("oklch(0.492 0.174 4.3)")
    await field.fill("no color")
    await browser.keyboard.press("Enter")
    await expect(theme.getByRole("alert")).toContainText("no color")

    await screen.getByRole("button", { name: "Changes", exact: true }).click()
    await screen.getByRole("button", { name: "Undo" }).first().click()
    await expect.poll(read).toBe(code)
  } finally {
    writeFileSync(file, code)
  }
})
