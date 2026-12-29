import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import type { NewNote, Note } from "../../shared/note.ts"
import { NoteStore } from "./NoteStore.ts"
import { waitForWork } from "./waitForWork.ts"

let dir: string
let file: string
const warn = vi.fn()
const input: Pick<Note, keyof NewNote> = {
  page: "/",
  viewport: "1280x720",
  comment: "Make it wider",
  selectedText: null,
  scope: "element",
  targets: [
    {
      tag: "p",
      source: "src/pages/index.astro:3:5",
      inside: null,
      nth: 0,
      selector: "main > p",
      text: "Hi",
      classes: "p-4",
      html: "<p>Hi</p>",
      box: { x: 0, y: 0, width: 10, height: 10 },
      component: null,
      island: null,
      componentFile: null,
      tailwind: null,
      gone: false,
    },
  ],
}

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "openotate-"))
  file = path.join(dir, ".openotate/notes.json")
  warn.mockClear()
})
afterEach(() => fs.rmSync(dir, { recursive: true }))

test("notes are still there after a restart", () => {
  const { id } = new NoteStore(file, warn).add(input)
  expect(new NoteStore(file, warn).get(id)).toMatchObject({ comment: "Make it wider" })
})

test("a file that cannot be read is kept, not overwritten", () => {
  fs.mkdirSync(path.dirname(file))
  fs.writeFileSync(file, "{ half")
  const store = new NoteStore(file, warn)
  store.add(input)
  expect(fs.readFileSync(`${file}.broken`, "utf8")).toBe("{ half")
  expect(warn).toHaveBeenCalledOnce()
})

test("waiting returns a note written before the wait began", async () => {
  const store = new NoteStore(file, warn)
  const { id } = store.add(input)
  expect(await waitForWork(store, 1000)).toMatchObject([{ id }])
})

test("waiting returns when a note arrives, and not for one the agent took", async () => {
  const store = new NoteStore(file, warn)
  store.act(store.add(input).id, "acknowledge")
  const work = waitForWork(store, 1000)
  const { id } = store.add(input)
  expect(await work).toMatchObject([{ id }])
})

test("waiting gives up after the timeout", async () => {
  expect(await waitForWork(new NoteStore(file, warn), 5)).toEqual([])
})
