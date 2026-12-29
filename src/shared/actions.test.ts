import { expect, test } from "vitest"
import { applyAction } from "./actions.ts"
import type { Note, Status } from "./note.ts"

const note = (status: Status): Note => ({
  id: "n1",
  createdAt: "2026-01-01T00:00:00.000Z",
  page: "/",
  viewport: "1280x720",
  comment: "Make it wider",
  selectedText: null,
  scope: "element",
  targets: [],
  status,
  waitingFor: "agent",
  thread: [],
  install: null,
})
const act = (status: Status, name: Parameters<typeof applyAction>[1], text?: string) =>
  applyAction(note(status), name, text, "now")

test("acknowledging takes the note off the agent's queue", () => {
  expect(act("pending", "acknowledge")).toMatchObject({ status: "acknowledged", waitingFor: null })
})

test("finished work waits for the owner, with the summary in the thread", () => {
  expect(act("acknowledged", "feedback", "Done")).toMatchObject({
    status: "feedback",
    waitingFor: "owner",
    thread: [{ from: "agent", text: "Done", at: "now" }],
  })
})

test("a reply to finished work gives it back to the agent", () => {
  expect(act("feedback", "reply", "Wider")).toMatchObject({
    status: "pending",
    waitingFor: "agent",
  })
})

test("the agent cannot change a resolved note", () => {
  expect(() => act("resolved", "feedback", "Done")).toThrow(
    "Cannot feedback note n1: it is resolved",
  )
})

test("an answer in words takes back what the agent asked to install", () => {
  const install = { command: ["pnpm", "add", "a"], state: "asked" as const, output: "" }
  const asked = { ...note("acknowledged"), install }
  expect(applyAction(asked, "ask", "Which?", "now").install).toBe(install)
  expect(applyAction(asked, "reply", "Use b", "now").install).toBeNull()
})
