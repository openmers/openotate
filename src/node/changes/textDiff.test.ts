import { expect, test } from "vitest"
import { diffText, undoText } from "./textDiff.ts"

const list = (...rows: string[]) => `[\n${rows.map((row) => `  ${row},\n`).join("")}]\n`
const undo = (before: string, after: string, now = after) => undoText(now, diffText(before, after))

test("undoes a change in the middle, at the ends and of a whole file", () => {
  for (const [before, after] of [
    ["a\nb\nc\n", "a\nB\nc\n"],
    ["a\nb\nc\n", "x\na\nc\ny\n"],
    ["a\nb", "a\nb\nc"],
    ["", "new"],
    ["old", ""],
  ] as const) {
    expect(undo(before, after)).toBe(before)
  }
})

test("undoes one change and keeps the others, also on the same line", () => {
  const one = list('{ name: "Konak", wait: "Today" }', "b")
  const two = list('{ name: "Center", wait: "Today" }', "b")
  const three = list("new", '{ name: "Center", wait: "Tomorrow" }', "B")
  expect(undo(one, two, three)).toBe(list("new", '{ name: "Konak", wait: "Tomorrow" }', "B"))
  expect(undo(two, three)).toBe(two)
})

test("does not touch code that changed again", () => {
  expect(undo("<p>Hello</p>", "<p>Hi</p>", "<p>High</p>")).toBeNull()
  expect(undo("<p>Hello</p>", "<p>Hi</p>", "<b>Bye</b>")).toBeNull()
})

test("does not guess between two places that look the same", () => {
  expect(undo("<i>a</i>", "<i>b</i>", "<i>b</i><i>b</i>")).toBeNull()
})
