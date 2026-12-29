import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, expect, test } from "vitest"
import type { ElementEdit } from "../../shared/style.ts"
import { editElement } from "./editElement.ts"
import { readElement } from "./readElement.ts"
import { readTheme } from "./readTheme.ts"

let root: string
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "openotate-"))
})
afterEach(() => fs.rmSync(root, { recursive: true }))

const write = (file: string, code: string) => fs.writeFileSync(path.join(root, file), code)
/** Changes the element at the start of the last line. */
function edit(code: string, change: ElementEdit["change"], file = "a.tsx"): string | false {
  write(file, code)
  const source = `${file}:${code.split("\n").length}:1`
  let result = code
  const done = editElement(root, root, { source, change }, (_file, _before, after) => {
    result = after
  })
  return done && result
}
const paint = { remove: ["bg-card"], add: ["bg-ember"] }

test("changes the classes where they are written", () => {
  expect(edit('<p class="bg-card p-4" />', paint, "a.astro")).toBe('<p class="p-4 bg-ember" />')
  expect(edit('<p class="[&_a]:p-1 bg-card" />', paint, "a.astro")).toBe(
    '<p class="[&_a]:p-1 bg-ember" />',
  )
  expect(edit('<p className={cn("p-4 bg-card", x)} />', paint)).toBe(
    '<p className={cn("p-4 bg-ember", x)} />',
  )
  expect(edit("<p class:list={['bg-card', x]} />", paint, "a.astro")).toBe(
    "<p class:list={['bg-ember', x]} />",
  )
  expect(edit('<p class="bg-card" id="a" />', { remove: ["bg-card"], add: [] }, "a.astro")).toBe(
    '<p id="a" />',
  )
})

test("adds the attribute that the element takes", () => {
  const add = { remove: [], add: ["p-4"] }
  expect(edit("<p />", add, "a.astro")).toBe('<p class="p-4" />')
  expect(edit("<p />", add)).toBe('<p className="p-4" />')
  // Classes of the component itself are not in the code of the page.
  expect(edit("<Card />", paint, "a.astro")).toBe('<Card className="bg-ember" />')
  write("Card.astro", "")
  expect(edit("<Card />", paint, "a.astro")).toBe('<Card class="bg-ember" />')
})

test("leaves code it cannot change to an agent", () => {
  expect(edit("<p className={look} />", paint)).toBe(false)
  expect(edit('<p className={cn("p-4", x)} />', paint)).toBe(false)
  expect(edit('<p className={cn(on && "bg-card")} />', paint)).toBe(false)
  expect(edit("<a href={to} />", { prop: "href", value: "/" })).toBe(false)
  expect(edit("text", { prop: "href", value: "/" })).toBe(false)
  const change = { prop: "href", value: "/" }
  const outside = { source: "../a.tsx:1:1", change }
  expect(editElement(root, root, outside, () => {})).toBe(false)
})

test("changes, adds and takes away an attribute", () => {
  expect(edit('<a href="/a" />', { prop: "href", value: "/b" })).toBe('<a href="/b" />')
  expect(edit("<a />", { prop: "title", value: 'A "b"' })).toBe('<a title={"A \\"b\\""} />')
  expect(edit('<a href="/a" id="x" />', { prop: "href", value: null })).toBe('<a id="x" />')
})

test("reads the choices of a component and its texts", () => {
  write(
    "button.tsx",
    `const buttonVariants = cva("p-1", {
      variants: { variant: { default: "", outline: "" }, size: { "icon-sm": "", lg: "" } },
      defaultVariants: { variant: "default" },
    })
    const x = <button data-slot="button" />`,
  )
  write("a.astro", '<Button size="lg" title="Go" href={to} class="p-4">Go</Button>')
  expect(readElement(root, root, "a.astro:1:1", "button")).toEqual({
    source: "a.astro:1:1",
    name: "Button",
    props: [
      { name: "title", value: "Go" },
      { name: "href", value: null },
    ],
    choices: [
      { name: "variant", options: ["default", "outline"], chosen: "default" },
      { name: "size", options: ["icon-sm", "lg"], chosen: "lg" },
    ],
  })
})

test("changes the component an element is drawn for", () => {
  const code = '<Button render={\n<a href="/" />} />'
  write("a.tsx", code)
  const change = (next: ElementEdit["change"]) => {
    let result = ""
    editElement(root, root, { source: "a.tsx:2:1", change: next }, (_file, _before, after) => {
      result = after
    })
    return result
  }
  expect(change(paint)).toBe(code.replace("<Button", '<Button className="bg-ember"'))
  expect(change({ prop: "size", value: "lg" })).toBe(code.replace("<Button", '<Button size="lg"'))
  expect(change({ prop: "href", value: "/b" })).toBe(code.replace('"/"', '"/b"'))
  expect(readElement(root, root, "a.tsx:2:1", "button")).toMatchObject({
    name: "Button",
    props: [{ name: "href", value: "/" }],
  })
})

test("reads the theme of the site, without the colors Tailwind comes with", async () => {
  const theme = await readTheme(path.resolve("playground"), path.resolve("playground/src"))
  expect(theme?.colors).toEqual([
    { name: "brand", value: "oklch(0.6 0.2 260)" },
    { name: "primary", value: "var(--primary)" },
  ])
  expect(theme?.radii).toContainEqual({ name: "lg", value: "var(--radius)" })
  expect(theme?.sizes.map(({ name }) => name)).toContain("sm")
  expect(theme?.screens[0]).toEqual({ name: "sm", value: "40rem" })
  expect(await readTheme(root, root)).toBe(null)
})
