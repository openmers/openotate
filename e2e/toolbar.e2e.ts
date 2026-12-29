import { test } from "@e2e-dev/web"
import { expect } from "e2e"

test("the toolbar is still open after a reload, and closed when it was closed", async ({
  app,
  browser,
  screen,
}) => {
  await app.open("/two")
  const panel = screen.getByRole("complementary", { name: "Notes" })
  await screen.getByRole("button", { name: "Openotate" }).click()
  await expect(panel).toBeVisible()
  await browser.reload()
  await expect(panel).toBeVisible()
  await screen.getByRole("button", { name: "Openotate" }).click()
  await expect(panel).toBeHidden()
  await browser.reload()
  await expect(screen.getByRole("button", { name: "Openotate" })).toBeVisible()
  await expect(panel).toBeHidden()
})

test("a source line opens in the viewer, which says so when no editor opens", async ({
  app,
  browser,
  screen,
}) => {
  await app.open("/two")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("heading", { name: "Page two" }).click()
  await screen.getByRole("textbox", { name: "What should change here?" }).fill("Smaller")
  await screen.getByRole("button", { name: "Add note" }).click()
  await screen.getByRole("button", { name: /^src\/pages\/two\.astro:/ }).click()

  // The code of the file, at the line of the element.
  const viewer = screen.getByRole("dialog", { name: "src/pages/two.astro" })
  await expect(viewer.getByText(/^\d+ lines$/)).toBeVisible()
  await expect(browser.locator("[data-marked]")).toContainText("Page two")
  await viewer.getByRole("button", { name: "Open src/pages/two.astro in the editor" }).click()
  await expect(viewer.getByRole("alert")).toContainText("Could not open src/pages/two.astro")

  await viewer.getByRole("searchbox", { name: "Search files" }).fill("pages one")
  await viewer.getByRole("button", { name: "src/pages/one.astro" }).click()
  await expect(
    screen.getByRole("dialog", { name: "src/pages/one.astro" }).getByText("17 lines"),
  ).toBeVisible()
  await browser.keyboard.press("Escape")
  await expect(screen.getByRole("dialog")).toBeHidden()
  await expect(screen.getByRole("complementary", { name: "Notes" })).toBeVisible()
})

test("a note and a reply being written are still there after a reload", async ({
  app,
  browser,
  screen,
}) => {
  await app.open("/")
  await screen.getByRole("button", { name: "Openotate" }).click()
  const field = screen.getByRole("textbox", { name: "What should change here?" })
  await screen.getByRole("button", { name: /^static/ }).click()
  await field.fill("First")
  await screen.getByRole("button", { name: "Add note" }).click()
  const card = screen.getByRole("listitem").filter({ hasText: "First" })
  await card.getByRole("button", { name: "Reply" }).click()
  await card.getByRole("textbox", { name: "Reply to the agent" }).fill("Half a rep")

  await screen.getByRole("button", { name: /^static/ }).click()
  await field.fill("Half a no")
  await screen.getByRole("radio", { name: "Every button" }).check()
  await browser.reload()

  await expect(field).toHaveValue("Half a no")
  await expect(screen.getByRole("radio", { name: "Every button" })).toBeChecked()
  await expect(screen.getByRole("region", { name: "New note" })).toContainText("Counter.tsx:7:")
  await expect(card.getByRole("textbox", { name: "Reply to the agent" })).toHaveValue("Half a rep")

  await screen
    .getByRole("region", { name: "New note" })
    .getByRole("button", { name: "Cancel" })
    .click()
  await screen.getByRole("button", { name: /^static/ }).click()
  await expect(field).toHaveValue("")

  await field.fill("Second")
  await screen.getByRole("button", { name: "Add note" }).click()
  await expect(screen.getByRole("listitem").first()).toContainText("Second")
  // Only the note on top is open.
  await expect(
    screen.getByRole("listitem").first().getByRole("button", { name: "Reply" }),
  ).toBeVisible()
  await expect(card.getByRole("button", { name: /Open/ })).toBeVisible()
  await expect(card.getByRole("textbox", { name: "Reply to the agent" })).toBeHidden()
})
