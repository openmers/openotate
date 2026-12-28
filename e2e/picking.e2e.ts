import { test } from "@e2e-dev/web"
import { expect } from "e2e"

test("Shift+click puts more elements in one note, or takes them out", async ({ app, screen }) => {
  await app.open("/")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("heading", { name: "First" }).click()
  const composer = screen.getByRole("region", { name: "New note" })
  await screen.getByRole("textbox", { name: "What should change here?" }).fill("Same size")
  await screen.getByRole("heading", { name: "Second" }).click({ modifiers: ["Shift"] })
  await expect(composer).toContainText("2 elements")
  await screen.getByRole("heading", { name: "Second" }).click({ modifiers: ["Shift"] })
  await expect(composer).toContainText("Shift+click adds more elements")
  await expect(screen.getByRole("textbox", { name: "What should change here?" })).toHaveValue(
    "Same size",
  )
})

test("a note keeps the text that was selected", async ({ app, browser, screen }) => {
  await app.open("/")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await browser.evaluate(`(() => {
    const heading = document.querySelector("h2")
    getSelection().setBaseAndExtent(heading.firstChild, 0, heading.firstChild, 3)
    heading.click()
    return null
  })()`)
  await expect(
    screen.getByRole("region", { name: "New note" }).getByText("Fir", { exact: true }),
  ).toBeVisible()
})

test("animations stop and go on", async ({ app, browser, screen }) => {
  await app.open("/")
  await screen.getByRole("button", { name: "Openotate" }).click()
  const state = () =>
    browser.evaluate(`document.querySelector("[aria-label=Spinner]").getAnimations()[0].playState`)
  await screen.getByRole("button", { name: "Pause animations" }).click()
  await expect.poll(state).toBe("paused")
  await screen.getByRole("button", { name: "Play animations" }).click()
  await expect.poll(state).toBe("running")
})
