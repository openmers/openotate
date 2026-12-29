import { test } from "@e2e-dev/web"
import { expect } from "e2e"

test("an element of an .astro file points at that file", async ({ app, screen }) => {
  await app.open("/")
  await expect(screen.getByRole("heading", { name: "Second" })).toHaveAttribute(
    "data-ot-src",
    /^src\/components\/Card\.astro:5:/,
  )
})

test("a shadcn button in an island points at the place it is used", async ({
  app,
  browser,
  screen,
}) => {
  await app.open("/")
  const button = screen.getByRole("button", { name: /^island/ })
  await expect(button).toHaveAttribute("data-ot-src", /^src\/components\/Counter\.tsx:7:/)
  // Hydrated: a click counts.
  await expect
    .poll(() => browser.evaluate("document.querySelector('astro-island[ssr]') === null"))
    .toBe(true)
  await button.click()
  await expect(button).toHaveText("island 1")
  await expect(button).toHaveAttribute("data-ot-src", /^src\/components\/Counter\.tsx:7:/)
})

test("React that never hydrates points at its source too", async ({ app, screen }) => {
  await app.open("/")
  await expect(screen.getByRole("button", { name: /^static/ })).toHaveAttribute(
    "data-ot-src",
    /^src\/components\/Counter\.tsx:7:/,
  )
})

test("a React component used in an .astro file points at that file", async ({ app, screen }) => {
  await app.open("/")
  await expect(screen.getByRole("button", { name: "bare" })).toHaveAttribute(
    "data-ot-src",
    /^src\/pages\/index\.astro:19:/,
  )
})
