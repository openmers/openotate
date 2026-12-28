import path from "node:path"
import { expect, test, vi } from "vitest"
import type { Target } from "../../shared/note.ts"
import { detailsReader } from "./detailsReader.ts"

const root = path.resolve("playground")
const warn = vi.fn()
const target = (classes: string, slot?: string): Target => ({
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
})
const read = async (classes: string, slot?: string) => {
  const [details] = await detailsReader(root, `${root}/src`, warn)([target(classes, slot)])
  return details
}

test("finds the file that defines a shadcn component", async () => {
  expect(await read("", "button")).toMatchObject({
    componentFile: "src/components/ui/button.tsx",
    tailwind: null,
  })
  expect(await read("", "no-such")).toMatchObject({ componentFile: null })
})

test("reads the CSS, the tokens and the better names from the site's theme", async () => {
  const details = await read("bg-brand p-[16px] not-tailwind")
  expect(details?.tailwind?.css).toContain("background-color: var(--color-brand)")
  expect(details?.tailwind?.tokens).toEqual({ "--color-brand": "oklch(0.6 0.2 260)" })
  expect(details?.tailwind?.better).toEqual({ "p-[16px]": "p-4" })
  expect(warn).not.toHaveBeenCalled()
})
