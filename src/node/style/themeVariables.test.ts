import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, expect, test } from "vitest"
import type { VariableEdit } from "../../shared/style.ts"
import { editVariable, themeVariables } from "./themeVariables.ts"

const css = `@import url("a;b.css");
@theme inline { --color-primary: var(--primary); --radius-lg: var(--radius) }
@theme { --color-brand: #f60; }
:root {
  /* --primary: red; */
  --primary: oklch(0.2 0 0); /* dark; ink */
  --radius: 0.5rem;
  --icon: url(data:a;b{c});
}
.dark {
  --primary: oklch(0.9 0 0)
}
@media (prefers-color-scheme: dark) { :root { --primary: #fff; } }
`
let root: string
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "openotate-"))
  fs.writeFileSync(path.join(root, "a.css"), css)
})
afterEach(() => fs.rmSync(root, { recursive: true }))

test("finds where the theme has its values", () => {
  const colors = ["primary", "brand", "gone"].map((name) => ({ name, value: "" }))
  const file = "a.css"
  expect(themeVariables(root, root, colors)).toEqual([
    {
      name: "brand",
      variable: "--color-brand",
      color: true,
      values: [{ file, block: "@theme", value: "#f60" }],
    },
    {
      name: "primary",
      variable: "--primary",
      color: true,
      values: [
        { file, block: ":root", value: "oklch(0.2 0 0)" },
        { file, block: ".dark", value: "oklch(0.9 0 0)" },
        { file, block: "@media (prefers-color-scheme: dark) :root", value: "#fff" },
      ],
    },
    {
      name: "radius",
      variable: "--radius",
      color: false,
      values: [{ file, block: ":root", value: "0.5rem" }],
    },
  ])
})

test("changes one value and leaves the rest of the file", () => {
  const change = (edit: Partial<VariableEdit>) => {
    let result = css
    const full = { file: "a.css", block: ".dark", variable: "--primary", value: "red", ...edit }
    editVariable(root, root, full, (_file, _before, after) => {
      result = after
    })
    return result
  }
  expect(change({})).toBe(css.replace("oklch(0.9 0 0)", "red"))
  expect(change({ block: ":root" })).toBe(css.replace("oklch(0.2 0 0)", "red"))
  expect(() => change({ block: ".light" })).toThrow("a.css has no --primary in .light")
  expect(() => change({ file: "../a.css" })).toThrow("has no --primary")
})
