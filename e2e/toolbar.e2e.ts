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

test("the panel says so when no editor opens", async ({ app, screen }) => {
  await app.open("/two")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("heading", { name: "Page two" }).click()
  await screen.getByRole("textbox", { name: "What should change here?" }).fill("Smaller")
  await screen.getByRole("button", { name: "Add note" }).click()
  await screen.getByRole("button", { name: /^src\/pages\/two\.astro:/ }).click()
  await expect(screen.getByRole("alert")).toContainText("Could not open src/pages/two.astro")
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
})
