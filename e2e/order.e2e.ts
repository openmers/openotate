import { readFileSync, writeFileSync } from "node:fs"
import { test } from "@e2e-dev/web"
import { expect } from "e2e"

const file = "playground/src/pages/order.astro"
const read = () => readFileSync(file, "utf8")
/** What `<main>` has, from top to bottom. */
const order = () =>
  read()
    .match(/<h1|<Offer \/>|<p|<ul/g)
    ?.join(" ")

// Each move loads the page again.
test("an element is moved in the code by dragging it and by a button", {
  tags: ["reloads"],
}, async ({ app, browser, screen }) => {
  const code = read()
  const shown = () =>
    browser.evaluate(() =>
      [...(document.querySelector("main")?.children ?? [])].map((one) => one.localName).join(" "),
    )
  await app.open("/order")
  await screen.getByRole("button", { name: "Openotate" }).click()
  try {
    // By its handle.
    await screen.getByRole("heading", { name: "Title" }).click()
    await screen.getByText("src/pages/order.astro:13:7").first().dragTo(screen.getByText("Last"))
    await expect.poll(order).toBe("<Offer /> <p <h1 <ul")
    await expect.poll(shown).toBe("section p h1 ul")

    // The element is still chosen after the reload, and can be dragged itself.
    await screen.getByRole("button", { name: "Move before the previous one" }).click()
    await expect.poll(order).toBe("<Offer /> <h1 <p <ul")
    await expect.poll(shown).toBe("section h1 p ul")
    await screen.getByRole("heading", { name: "Title" }).dragTo(screen.getByText("Last"))
    await expect.poll(order).toBe("<Offer /> <p <h1 <ul")
    await expect.poll(shown).toBe("section p h1 ul")

    // The section is all that `Offer.astro` draws, so `<Offer />` moves.
    await screen.getByRole("button", { name: "Cancel" }).click()
    await screen.getByRole("heading", { name: "Offer" }).click()
    await screen.getByRole("button", { name: "Choose the element around it" }).click()
    await screen.getByRole("button", { name: "Move after the next one" }).click()
    await expect.poll(order).toBe("<p <Offer /> <h1 <ul")
    await expect.poll(shown).toBe("p section h1 ul")

    // On the middle of another block as wide: next to it, not into it.
    await screen.getByRole("button", { name: "Cancel" }).click()
    await screen.getByRole("heading", { name: "Title" }).click()
    await screen.getByText("src/pages/order.astro:17:7").first().dragTo(screen.getByText("Offer"))
    await expect.poll(order).toBe("<p <h1 <Offer /> <ul")
    await expect.poll(shown).toBe("p h1 section ul")

    // One item of a list from data is no code of its own.
    await screen.getByRole("button", { name: "Cancel" }).click()
    await screen.getByText("Two").click()
    await screen.getByRole("button", { name: "Move before the previous one" }).click()
    await expect(
      screen
        .getByRole("listitem")
        .filter({ hasText: "Move the first element right before the second one." }),
    ).toBeVisible()
    expect(order()).toBe("<p <h1 <Offer /> <ul")
    // Copied, and the copy removed again.
    await screen.getByRole("heading", { name: "Title" }).click()
    await screen.getByRole("button", { name: "Duplicate the element" }).click()
    await expect.poll(order).toBe("<p <h1 <h1 <Offer /> <ul")
    await expect.poll(shown).toBe("p h1 h1 section ul")
    await screen.getByRole("button", { name: "Delete the element" }).click()
    await expect.poll(order).toBe("<p <h1 <Offer /> <ul")
    await expect.poll(shown).toBe("p h1 section ul")
    // Nothing else is chosen in its place.
    await expect(screen.getByRole("button", { name: "Delete the element" })).toBeHidden()

    // Else the page of the next test loads again while it types.
    writeFileSync(file, code)
    await expect.poll(shown).toBe("h1 section p ul")
    await expect
      .poll(() => browser.evaluate("performance.now() > 1500").catch(() => false))
      .toBe(true)
  } finally {
    if (read() !== code) writeFileSync(file, code)
  }
})
