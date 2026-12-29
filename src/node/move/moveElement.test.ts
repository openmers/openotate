import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, expect, test } from "vitest"
import type { ElementAction, ElementMove } from "../../shared/move.ts"
import { copyOrRemove } from "./copyOrRemove.ts"
import { moveElement } from "./moveElement.ts"

let root: string
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "openotate-move-"))
  fs.mkdirSync(path.join(root, "src"))
})
afterEach(() => fs.rmSync(root, { recursive: true }))

const write = (name: string, code: string) => fs.writeFileSync(path.join(root, "src", name), code)
const read = (name: string) => fs.readFileSync(path.join(root, "src", name), "utf8")
const at = (source: string, nth = 0, count = 1) => ({ source: `src/${source}`, nth, count })
const move = (
  moved: ElementMove["moved"],
  where: ElementMove["where"],
  target: ElementMove["moved"],
  files: string[] = [],
) =>
  moveElement(
    root,
    path.join(root, "src"),
    { id: 1, moved, target, where, files },
    (file, _, code) => fs.writeFileSync(path.join(root, file), code),
  )

const page =
  "<main>\n  <h1>A</h1>\n\n  <p>\n    B\n  </p>\n\n  <div>\n    <i>C</i>\n  </div>\n</main>\n"

test.each([
  [
    "2:3",
    "after",
    "4:3",
    "<main>\n  <p>\n    B\n  </p>\n\n  <h1>A</h1>\n\n  <div>\n    <i>C</i>\n  </div>\n</main>\n",
  ],
  [
    "8:3",
    "before",
    "2:3",
    "<main>\n  <div>\n    <i>C</i>\n  </div>\n\n  <h1>A</h1>\n\n  <p>\n    B\n  </p>\n</main>\n",
  ],
  [
    "4:3",
    "inside",
    "8:3",
    "<main>\n  <h1>A</h1>\n\n  <div>\n    <i>C</i>\n    <p>\n      B\n    </p>\n  </div>\n</main>\n",
  ],
  [
    "9:5",
    "after",
    "2:3",
    "<main>\n  <h1>A</h1>\n\n  <i>C</i>\n\n  <p>\n    B\n  </p>\n\n  <div>\n  </div>\n</main>\n",
  ],
] as const)("moves whole lines with their indent (%s %s %s)", (moved, where, target, expected) => {
  write("a.astro", page)
  expect(move(at(`a.astro:${moved}`), where, at(`a.astro:${target}`))).toBe(true)
  expect(read("a.astro")).toBe(expected)
})

test("moves an element within a line", () => {
  write("a.tsx", "const a = <p><b>1</b> <i>2</i></p>")
  expect(move(at("a.tsx:1:14"), "after", at("a.tsx:1:23"))).toBe(true)
  expect(read("a.tsx")).toBe("const a = <p> <i>2</i> <b>1</b></p>")
})

const hero =
  '---\nimport Box from "./Box.astro"\n---\n<Box><h1>Hero</h1></Box>\n<style>h1 {}</style>'
const index = (...lines: string[]) =>
  [
    "---",
    'import Hero from "./Hero.astro"',
    'import { Faq } from "@/Faq"',
    "---",
    "<main>",
    ...lines,
    "</main>",
  ].join("\n")

test("moves a component in the file that uses it, when it draws only the element", () => {
  write("Hero.astro", "<section>Hero</section>\n<style>h1 {}</style>")
  write("Faq.tsx", "export function Faq() {\n  return (\n    <ul />\n  )\n}")
  write("index.astro", index("  <Hero />", "  <Faq client:load />", "  <p />"))
  write("about.astro", index("  <Faq />", "  <Hero />"))
  const [first, second] = [at("Hero.astro:1:1"), at("Faq.tsx:3:5")]
  // Both pages have the two.
  expect(move(first, "after", second)).toBe(false)
  expect(move(first, "after", second, ["src/index.astro"])).toBe(true)
  expect(read("index.astro")).toBe(index("  <Faq client:load />", "  <Hero />", "  <p />"))
  expect(read("about.astro")).toBe(index("  <Faq />", "  <Hero />"))
})

test("follows a component through another one, and tells equal ones apart by their order", () => {
  write("Box.astro", "<div><slot /></div>")
  write("Hero.astro", hero)
  write("index.astro", index('  <Hero id="1" />', '  <Hero id="2" />', "  <p />"))
  expect(move(at("Box.astro:1:1", 1, 2), "before", at("Box.astro:1:1", 0, 2))).toBe(true)
  expect(read("index.astro")).toBe(index('  <Hero id="2" />', '  <Hero id="1" />', "  <p />"))
})

test("changes nothing when it takes more than moving code", () => {
  const list =
    "const a = (\n  <ul>\n    {items.map((item) => <li><b>{item}</b><i /></li>)}\n    <p />\n  </ul>\n)"
  write("a.tsx", list)
  write("b.astro", '<Card>\n  <p slot="top" />\n  <div />\n  <Icon />\n</Card>')
  const [item, bold, italic, after] = ["3:26", "3:30", "3:43", "4:5"].map((one) => `a.tsx:${one}`)
  // One item of the data before another.
  expect(move(at(`${item}`, 1, 2), "before", at(`${item}`, 0, 2))).toBe(false)
  // Out of the function that has `item`, and into another item.
  expect(move(at(`${bold}`), "after", at(`${after}`))).toBe(false)
  expect(move(at(`${bold}`, 0, 2), "after", at(`${italic}`, 1, 2))).toBe(false)
  // Out of its slot, and into a component that may not show it.
  expect(move(at("b.astro:2:3"), "inside", at("b.astro:3:3"))).toBe(false)
  expect(move(at("b.astro:3:3"), "inside", at("b.astro:4:3"))).toBe(false)
  // Into itself, and of an element without a place in the code.
  expect(move(at("b.astro:1:1"), "before", at("b.astro:3:3"))).toBe(false)
  expect(move({ source: null, nth: 0, count: 0 }, "before", at("b.astro:3:3"))).toBe(false)
  expect(read("a.tsx")).toBe(list)
  // In every item at once is what the code says.
  expect(move(at(`${bold}`, 1, 2), "after", at(`${italic}`, 1, 2))).toBe(true)
  expect(read("a.tsx")).toContain("<li><i /><b>{item}</b></li>")
})

const act = (
  action: ElementAction["action"],
  element: ElementAction["element"],
  files: string[] = [],
) =>
  copyOrRemove(root, path.join(root, "src"), { id: 1, action, element, files }, (file, _, code) =>
    fs.writeFileSync(path.join(root, file), code),
  )

test("copies and removes whole lines, and an element within a line", () => {
  write("a.astro", "<main>\n  <h1>A</h1>\n\n  <p><b>1</b><i /></p>\n</main>\n")
  expect(act("copy", at("a.astro:2:3"))).toBe(true)
  expect(read("a.astro")).toBe(
    "<main>\n  <h1>A</h1>\n\n  <h1>A</h1>\n\n  <p><b>1</b><i /></p>\n</main>\n",
  )
  expect(act("remove", at("a.astro:4:3"))).toBe(true)
  expect(act("copy", at("a.astro:4:6"))).toBe(true)
  expect(act("remove", at("a.astro:4:22"))).toBe(true)
  expect(read("a.astro")).toBe("<main>\n  <h1>A</h1>\n\n  <p><b>1</b><b>1</b></p>\n</main>\n")
})

test("copies and removes the use of a component on the page that is open", () => {
  write("Box.astro", "<div><slot /></div>")
  write("Hero.astro", hero)
  write("index.astro", index("  <Hero />", "  <p />"))
  write("about.astro", index("  <Hero />"))
  expect(act("remove", at("Box.astro:1:1"))).toBe(false)
  expect(act("copy", at("Box.astro:1:1"), ["src/index.astro"])).toBe(true)
  expect(read("index.astro")).toBe(index("  <Hero />", "  <Hero />", "  <p />"))
  expect(act("remove", at("Box.astro:1:1", 1, 2), ["src/index.astro"])).toBe(true)
  expect(read("index.astro")).toBe(index("  <Hero />", "  <p />"))
  expect(read("Hero.astro")).toBe(hero)
  expect(read("about.astro")).toBe(index("  <Hero />"))
})

test("does not remove what comes from data, or what an expression needs", () => {
  const code = "<ul>\n  {items.map(() => <li><b /></li>)}\n  {one && <p />}\n</ul>\n<i />"
  write("a.astro", code)
  expect(act("remove", at("a.astro:2:20", 1, 2))).toBe(false)
  expect(act("remove", at("a.astro:2:24", 1, 2))).toBe(false)
  expect(act("remove", at("a.astro:3:11"))).toBe(false)
  expect(read("a.astro")).toBe(code)
})
