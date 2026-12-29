import { test } from "@e2e-dev/web"
import { expect } from "e2e"

test("the panel is dragged to another place and stays there", async ({ app, browser, screen }) => {
  await app.open("/two")
  await screen.getByRole("button", { name: "Openotate" }).click()
  const panel = screen.getByRole("complementary", { name: "Notes" })
  await expect(panel).toBeVisible()
  const place = async () =>
    JSON.parse(String(await browser.evaluate("localStorage.getItem('openotate:place')")))
  await panel
    .getByRole("heading", { name: "Notes" })
    .dragTo(screen.getByRole("heading", { name: "Page two" }))
  await expect.poll(place).toMatchObject({ side: "top" })
  const { left } = await place()
  await browser.reload()
  await expect(panel).toBeVisible()
  expect(await place()).toMatchObject({ side: "top", left })
})
