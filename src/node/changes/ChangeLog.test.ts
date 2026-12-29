import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, expect, test } from "vitest"
import { readSite } from "../files/siteFiles.ts"
import { NoteStore } from "../store/NoteStore.ts"
import { ChangeLog } from "./ChangeLog.ts"
import { type AgentRecorder, recordAgent } from "./recordAgent.ts"

let root: string
let store: NoteStore
let log: ChangeLog
let agent: AgentRecorder
const logFile = () => path.join(root, ".openotate/changes.json")
const read = (file: string) => fs.readFileSync(path.join(root, file), "utf8")
const write = (file: string, code: string) => fs.writeFileSync(path.join(root, file), code)
const add = (comment: string) =>
  store.add({
    page: "/",
    viewport: "1x1",
    comment,
    selectedText: null,
    scope: "element",
    targets: [],
  })

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "openotate-"))
  fs.mkdirSync(path.join(root, "dist"))
  store = new NoteStore(path.join(root, ".openotate/notes.json"), () => {})
  log = new ChangeLog(root, logFile())
  agent = recordAgent(store, log, () => readSite(root, path.join(root, "dist")))
  write("a.txt", "one\ntwo\nthree\n")
  write("old.txt", "old\n")
})
afterEach(() => fs.rmSync(root, { recursive: true }))

test("records what the agent did for a note, and undoes all of it", () => {
  const { id } = add("Do it")
  write("a.txt", "one\ntwo\nthree!\n")
  store.act(id, "acknowledge")
  write("a.txt", "ONE\ntwo\nthree!\n")
  write("new.txt", "new\n")
  write("dist/out.txt", "built\n")
  fs.rmSync(path.join(root, "old.txt"))
  store.act(id, "feedback", "Done")
  write("a.txt", "ONE\ntwo\nthree!\nfour\n")

  const [change] = log.list()
  expect(log.list()).toHaveLength(1)
  expect(change).toMatchObject({ by: "agent", note: "Do it", state: "made" })
  expect(change?.files.map(({ kind, file }) => `${kind} ${file}`).sort()).toEqual([
    "changed a.txt",
    "created new.txt",
    "deleted old.txt",
  ])
  // Still there after a restart.
  const later = new ChangeLog(root, logFile())
  later.undo(change?.id ?? "")
  expect(read("a.txt")).toBe("one\ntwo\nthree!\nfour\n")
  expect(read("old.txt")).toBe("old\n")
  expect(fs.existsSync(path.join(root, "new.txt"))).toBe(false)
  expect(later.list()[0]?.state).toBe("undone")
})

test("undoes nothing when a part changed again", () => {
  const { id } = add("Do it")
  store.act(id, "acknowledge")
  write("a.txt", "ONE\ntwo\nthree\n")
  write("new.txt", "new\n")
  store.act(id, "feedback", "Done")
  write("new.txt", "mine\n")
  log.undo(log.list()[0]?.id ?? "")
  expect(log.list()[0]?.state).toBe("blocked")
  expect(read("a.txt")).toBe("ONE\ntwo\nthree\n")
  expect(read("new.txt")).toBe("mine\n")
})

test("keeps what the owner does while the agent works apart", () => {
  const { id } = add("Do it")
  store.act(id, "acknowledge")
  write("a.txt", "ONE\ntwo\nthree\n")
  agent.asOwner(() => write("old.txt", "owner\n"))
  store.act(id, "feedback", "Done")
  expect(log.list().map(({ files }) => files.map(({ file }) => file))).toEqual([["a.txt"]])
})
