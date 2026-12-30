import { test } from "@e2e-dev/web"
import { expect } from "e2e"

test("the site's config decides what the editor has on which page", { tags: ["editor"] }, async ({
  app,
  browser,
  screen,
}) => {
  await app.open("/email")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen
    .getByRole("complementary", { name: "Notes" })
    .getByRole("button", { name: "Settings" })
    .click()
  await screen.getByRole("checkbox", { name: "AI editor" }).click()

  // Only the parts and components of the editor for emails, and no bar.
  const components = screen.getByRole("complementary", { name: "Components" })
  await expect(components.getByText("Greeting", { exact: true })).toBeVisible()
  await expect(components.getByText("Button", { exact: true })).toBeVisible()
  await expect(components.getByText("Offer", { exact: true })).toBeHidden()
  await expect(screen.getByRole("button", { name: "Layers", exact: true })).toBeHidden()
  await expect(screen.getByRole("button", { name: "Leave the editor" })).toBeHidden()

  // A component of a package goes to the agent with its package and its page.
  await components
    .getByText("Button", { exact: true })
    .dragTo(browser.frameLocator("iframe[name=openotate-site]").getByText("Hello"))
  const notes = screen.getByRole("complementary", { name: "Notes" })
  const card = notes.getByRole("listitem").filter({ hasText: "Button component" })
  await expect(card).toContainText("@react-email/components")
  await expect(card).toContainText("https://react.email/docs/components/button")

  // A panel of the site itself, in React, on a page without an island.
  await screen.getByRole("button", { name: "Templates", exact: true }).click()
  await screen.getByRole("button", { name: "Invoice for /email" }).click()
  await screen.getByRole("button", { name: "Notes", exact: true }).click()
  await expect(
    notes.getByRole("listitem").filter({ hasText: "Use the invoice template" }),
  ).toContainText("src/pages/email.astro:13:7")

  // Another page has the usual editor, without the components for emails.
  await app.open("/order")
  await expect(screen.getByRole("button", { name: "Leave the editor" })).toBeVisible()
  await screen.getByRole("button", { name: "Components", exact: true }).click()
  await screen.getByRole("button", { name: /^shadcn/ }).click()
  await expect(components.getByText("Offer", { exact: true })).toBeVisible()
  await expect(components.getByText("Greeting", { exact: true })).toBeHidden()
})
