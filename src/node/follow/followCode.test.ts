import { EventEmitter } from "node:events"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { expect, test } from "vitest"
import type { Note } from "../../shared/note.ts"
import { NoteStore } from "../store/NoteStore.ts"
import { followCode } from "./followCode.ts"

test("a note follows its element, also when it goes away and comes back", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "openotate-"))
  const file = path.join(root, "a.tsx")
  const watcher = new EventEmitter()
  const write = (code: string) => {
    fs.writeFileSync(file, code)
    watcher.emit("change", file)
  }
  write("<div>\n<p>One</p>\n<b>Two</b>\n</div>")
  const store = new NoteStore(path.join(root, "notes.json"), () => {})
  const codeFile = path.join(root, "code.json")
  followCode(root, store, watcher, codeFile)
  store.add({ targets: [{ source: "a.tsx:3:1", inside: null }] } as unknown as Note)
  const target = () => store.list()[0]?.targets[0]

  write("<div>\n<p>One</p>\n<p>New</p>\n<b>Two</b>\n</div>")
  expect(target()?.source).toBe("a.tsx:4:1")
  write("<div>\n<p>One</p>\n<p>New</p>\n</div>")
  expect(target()).toMatchObject({ source: "a.tsx:4:1", gone: true })
  write("<div>\n<b>Two</b>\n</div>")
  expect(target()).toMatchObject({ source: "a.tsx:2:1", gone: false })

  // The dev server is off during this edit.
  fs.writeFileSync(file, "<div>\n<p>One</p>\n<b>Two</b>\n</div>")
  followCode(root, store, new EventEmitter(), codeFile)
  expect(target()?.source).toBe("a.tsx:3:1")
  fs.rmSync(root, { recursive: true })
})
