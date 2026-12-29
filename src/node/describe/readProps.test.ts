import path from "node:path"
import { expect, test } from "vitest"
import { readProps } from "./readProps.ts"

const root = path.resolve("playground")

test("reads the props where the element is used", () => {
  expect(readProps(root, "src/components/Counter.tsx:7:7")).toEqual({
    variant: "outline",
    onClick: "{() => setN(n + 1)}",
  })
  expect(readProps(root, "src/pages/index.astro:19:7")).toEqual({ size: "sm" })
})

test("knows nothing of a place without an element or a file that is gone", () => {
  expect(readProps(root, "src/pages/index.astro:1:1")).toEqual({})
  expect(readProps(root, "src/gone.tsx:1:1")).toEqual({})
})
