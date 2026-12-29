import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, expect, test } from "vitest"
import type { TextEdit } from "../../shared/protocol.ts"
import { editText } from "./editText.ts"

let root: string
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "openotate-edit-"))
  fs.mkdirSync(path.join(root, "src"))
})
afterEach(() => fs.rmSync(root, { recursive: true }))

const write = (name: string, code: string) => fs.writeFileSync(path.join(root, "src", name), code)
const read = (name: string) => fs.readFileSync(path.join(root, "src", name), "utf8")
const edit = (before: string, after: string, more: Partial<TextEdit> = {}) =>
  editText(root, path.join(root, "src"), {
    id: 1,
    source: null,
    before,
    after,
    place: null,
    ...more,
  })

test.each([
  ["a.astro", "<p>\n  Hi\n  you <b>x</b>\n</p>", "Hi you", "<p>\n  A {b} & c <b>x</b>\n</p>"],
  ["a.tsx", "const a = <p>Tea &amp; {n}</p>", "Tea &", "const a = <p>A {b} & c {n}</p>"],
])("keeps the text a text between tags (%s)", (name, code, before, expected) => {
  write(name, code)
  expect(edit(before, "A {b} & c")).toEqual({ kind: "written" })
  expect(read(name)).toBe(expected.replace("A {b} & c", "A &#123;b&#125; &amp; c"))
})

test.each([
  [
    "a.ts",
    "export const t = { Old: 'Old' }",
    `It's "\${new}"`,
    `export const t = { Old: 'It\\'s "\${new}"' }`,
  ],
  ["a.ts", "export const t = `Old`", "`$", "export const t = `\\`$`"],
  [
    "a.astro",
    '---\nconst t = "Old"\n---\n<p class="Old">{t}</p>',
    'a "b"',
    '---\nconst t = "a \\"b\\""\n---\n<p class="Old">{t}</p>',
  ],
  ["a.astro", '<Card title="Old" />', 'a "b" & c', '<Card title={"a \\"b\\" & c"} />'],
  ["a.json", '{ "Old": "Old" }', 'a "b"', '{ "Old": "a \\"b\\"" }'],
  ["a.yaml", "title: Old\n", "a: b", 'title: "a: b"\n'],
  ["a.md", "---\ntitle: Old\n---\n\nOlder\n", "a: b", '---\ntitle: "a: b"\n---\n\nOlder\n'],
  ["a.md", "# Old\n\nOld one\n", "a *b*", "# a \\*b\\*\n\nOld one\n"],
  ["a.md", "[Tea](/) Old\n", "New", "[Tea](/) New\n"],
  ["a.md", "Run `Old` now", "a_*b*", "Run `a_*b*` now"],
  ["a.md", "Old\\\nnext", "1. a", "1\\. a\\\nnext"],
  ["a.mdx", '---\ntitle: "Old"\n---\n', "New", '---\ntitle: "New"\n---\n'],
  [
    "a.mdx",
    '<Card class="Old"\n  title="Old" />\n',
    "New",
    '<Card class="Old"\n  title="New" />\n',
  ],
  ["a.mdx", '<Card title="Old" />\n', "{a}", '<Card title={"{a}"} />\n'],
  ["a.mdx", 'Say "Old" now\n\n{"Old"}\n', 'a "b"', 'Say "Old" now\n\n{"a \\"b\\""}\n'],
  ["a.md", "See **Old** here", "New", "See **New** here"],
])("writes a text the way the file needs it (%s, %s)", (name, code, after, expected) => {
  write(name, code)
  expect(edit("Old", after)).toEqual({ kind: "written" })
  expect(read(name)).toBe(expected)
})

test("finds a Markdown paragraph over two lines, with curly quotes on the page", () => {
  write("a.md", "It's a\nlong text\n")
  expect(edit("It’s a long text", "Short")).toEqual({ kind: "written" })
  expect(read("a.md")).toBe("Short\n")
})

test("finds a Markdown text again after its signs were escaped", () => {
  write("a.md", "- Old\n")
  const text = "- a *b* (c) #1 [d] – e…"
  edit("Old", text)
  expect(edit(text, "Old")).toEqual({ kind: "written" })
  expect(read("a.md")).toBe("- Old\n")
})

test("finds a Markdown text whose dashes and dots are typeset on the page", () => {
  write("a.md", "First -- wait...\n")
  expect(edit("First – wait…", "Go")).toEqual({ kind: "written" })
})

test("keeps a number in YAML a number", () => {
  write("a.yaml", "price: 10\n")
  edit("10", "12")
  expect(read("a.yaml")).toBe("price: 12\n")
})

test("prefers the element itself to the same text elsewhere", () => {
  write("a.tsx", "const a = [<b>Go</b>, <b>Go</b>]")
  expect(edit("Go", "Run", { source: "src/a.tsx:1:23" })).toEqual({ kind: "written" })
  expect(read("a.tsx")).toBe("const a = [<b>Go</b>, <b>Run</b>]")
})

test("asks when the text can come from several places, and takes the answer", () => {
  write("a.ts", 'const a = "Go"')
  write("b.tsx", 'const b = "Go"\nconst c = <p>{b}</p>')
  const places = [
    { place: "src/b.tsx:1:11", code: 'const b = "Go"' },
    { place: "src/a.ts:1:11", code: 'const a = "Go"' },
  ]
  expect(edit("Go", "Run", { source: "src/b.tsx:2:11" })).toEqual({ kind: "choose", places })
  expect(read("a.ts") + read("b.tsx")).not.toContain("Run")
  expect(edit("Go", "Run", { place: "src/a.ts:1:11" })).toEqual({ kind: "written" })
  expect(read("a.ts")).toBe('const a = "Run"')
})

test("writes nothing when the code does not have the text", () => {
  write("a.tsx", "const a = <p>Total {n}</p>")
  expect(edit("Total 3", "Total 4")).toEqual({ kind: "unknown" })
  expect(edit("Total", "Sum", { place: "../secret:1:1" })).toEqual({ kind: "unknown" })
  expect(read("a.tsx")).toBe("const a = <p>Total {n}</p>")
})
