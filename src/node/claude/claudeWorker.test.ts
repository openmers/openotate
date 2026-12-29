import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { NoteStore } from "../store/NoteStore.ts"
import { claudeWorker } from "./claudeWorker.ts"

let dir: string
let store: NoteStore
const url = "http://localhost:1/mcp"
const runs = () => fs.readFileSync(path.join(dir, "runs"), "utf8").trim().split("\n")
const settings = () => path.join(dir, ".openotate/settings.json")

/** A program in place of Claude Code that writes down its arguments. */
const program = (then: string) => {
  const file = path.join(dir, "claude")
  fs.writeFileSync(file, `#!/bin/sh\ncat > /dev/null\necho "$*" >> runs\n${then}\n`, {
    mode: 0o755,
  })
  return file
}
const add = () =>
  store.add({
    page: "/",
    viewport: "1x1",
    comment: "Wider",
    selectedText: null,
    scope: "element",
    targets: [],
  })

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "openotate-"))
  store = new NoteStore(path.join(dir, ".openotate/notes.json"), () => {})
})
afterEach(() => fs.rmSync(dir, { recursive: true }))

test("starts only when turned on, and stays on after a restart", async () => {
  const claude = claudeWorker(dir, store, settings(), program("exit 0"))
  claude.connect(url, true)
  add()
  expect(claude.state()).toMatchObject({ on: false, working: false })
  claude.turn(true)
  expect(claude.state().working).toBe(true)
  await vi.waitFor(() =>
    expect(claude.state()).toMatchObject({ on: true, working: false, error: null }),
  )
  expect(runs()).toEqual([expect.stringContaining(url)])
  expect(runs()[0]).toContain("--tools Read,Edit,Write,Glob,Grep --allowedTools mcp__openotate")
  expect(claudeWorker(dir, store, settings()).state().on).toBe(true)
})

test("a note left during a run gets the next one, and one that fails is not tried again", async () => {
  const claude = claudeWorker(dir, store, settings(), program("echo Not logged in; exit 1"))
  claude.connect(url, true)
  claude.turn(true)
  const { id } = add()
  add()
  await vi.waitFor(() => expect(runs()).toHaveLength(2))
  await vi.waitFor(() => expect(claude.state().working).toBe(false))
  expect(claude.state().error).toContain("Not logged in")
  store.act(id, "reply", "Try again")
  await vi.waitFor(() => expect(runs()).toHaveLength(3))
  await vi.waitFor(() => expect(claude.state().working).toBe(false))
})

test("says so when Claude Code is not there", async () => {
  const claude = claudeWorker(dir, store, settings(), path.join(dir, "nothing"))
  claude.connect(url, true)
  claude.turn(true)
  add()
  await vi.waitFor(() => expect(claude.state().error).toContain("not installed"))
})

test("does not start for a site that other computers can open", () => {
  const claude = claudeWorker(dir, store, settings(), program("exit 0"))
  claude.connect(url, false)
  expect(() => claude.turn(true)).toThrow("other computers")
  add()
  expect(claude.state()).toMatchObject({ on: false, working: false })
})
