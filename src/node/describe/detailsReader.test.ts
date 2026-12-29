import path from "node:path"
import { expect, test, vi } from "vitest"
import type { NewNote } from "../../shared/note.ts"
import { detailsReader } from "./detailsReader.ts"

const root = path.resolve("playground")
const warn = vi.fn()
const target = (classes: string, slot?: string): NewNote["targets"][number] => ({
  tag: "button",
  source: "src/pages/index.astro:19:7",
  inside: null,
  nth: 0,
  selector: "button",
  text: "",
  classes,
  html: "",
  box: { x: 0, y: 0, width: 0, height: 0 },
  component: slot ? { slot, variant: null, size: null } : null,
  island: null,
  variables: { "--radius": "0.625rem" },
})
const read = async (classes: string, slot?: string) => {
  const [details] = await detailsReader(root, `${root}/src`, warn)([target(classes, slot)])
  return details
}

test("finds the file that defines a shadcn component", async () => {
  expect(await read("", "button")).toMatchObject({
    componentFile: "src/components/ui/button.tsx",
    // The code at the source says `<Button size="sm">`; the element itself says nothing.
    component: { slot: "button", variant: null, size: "sm" },
    tailwind: null,
  })
  expect(await read("", "no-such")).toMatchObject({ componentFile: null })
})

// Tailwind compares all its classes for the better names, which takes seconds on a busy computer.
test("reads the CSS, the tokens and the better names from the site's theme", {
  timeout: 20_000,
}, async () => {
  const details = await read("bg-brand p-[16px] not-tailwind")
  expect(details?.tailwind?.css).toContain("background-color: var(--color-brand)")
  expect(details?.tailwind?.tokens).toEqual({ "--color-brand": "oklch(0.6 0.2 260)" })
  expect(details?.tailwind?.better).toEqual({ "p-[16px]": "p-4" })
  expect(warn).not.toHaveBeenCalled()
})

test("the value a variable has on the page wins from Tailwind's default", async () => {
  const details = await read("rounded-lg")
  expect(details?.tailwind?.tokens).toEqual({ "--radius": "0.625rem" })
  expect(details).not.toHaveProperty("variables")
})
