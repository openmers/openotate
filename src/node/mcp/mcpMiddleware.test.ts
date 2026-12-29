import fs from "node:fs"
import http from "node:http"
import type { AddressInfo } from "node:net"
import os from "node:os"
import path from "node:path"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { NoteStore } from "../store/NoteStore.ts"
import { mcpMiddleware } from "./mcpMiddleware.ts"

let dir: string
let store: NoteStore
let server: http.Server
let url: URL
let client: Client

const ask = vi.fn()
const fail = (error: unknown) => {
  throw error
}
const call = async (name: string, args: Record<string, unknown> = {}) => {
  const { content, isError } = await client.callTool({ name, arguments: args })
  const [{ text }] = content as [{ text: string }]
  return isError ? text : JSON.parse(text)
}

beforeEach(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "openotate-"))
  store = new NoteStore(path.join(dir, "notes.json"), fail)
  server = http.createServer(mcpMiddleware(store, { ask, answer: fail }, fail))
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  url = new URL(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`)
  client = new Client({ name: "test", version: "1" })
  await client.connect(new StreamableHTTPClientTransport(url))
})
afterEach(async () => {
  await client.close()
  server.closeAllConnections()
  server.close()
  fs.rmSync(dir, { recursive: true })
})

const add = () =>
  store.add({
    page: "/",
    viewport: "1x1",
    comment: "Wider",
    selectedText: null,
    scope: "element",
    targets: [],
  })

test("an agent watches, takes a note and hands it back", async () => {
  const watching = call("watch", { timeoutSeconds: 5 })
  const { id } = add()
  expect(await watching).toMatchObject([{ id, comment: "Wider" }])

  await call("acknowledge", { id })
  await call("feedback", { id, text: "Made it wider" })
  expect(store.get(id)).toMatchObject({
    status: "feedback",
    thread: [{ from: "agent", text: "Made it wider" }],
  })
})

test("the agent is told why something is refused", async () => {
  const { id } = add()
  store.act(id, "resolve")
  expect(await call("acknowledge", { id })).toContain("it is resolved")
  expect(await call("get", { id: "nope" })).toContain("No note nope")
})

test("an agent asks to install something", async () => {
  const { id } = add()
  await call("install", { id, with: "shadcn", names: ["button"] })
  expect(ask).toHaveBeenCalledWith(id, { with: "shadcn", names: ["button"] })
})

test("a page of another site is refused", async () => {
  const response = await fetch(url, { method: "POST", headers: { origin: "https://evil.example" } })
  expect(response.status).toBe(403)
})
