import http from "node:http"
import type { AddressInfo } from "node:net"
import { afterEach, beforeEach, expect, test } from "vitest"
import type { Note } from "../../shared/note.ts"
import { readPage } from "./readPage.ts"

let server: http.Server
let site: string
const note = (comment: string, answer = ""): Note => ({
  id: "n1",
  createdAt: "2026-01-01T00:00:00.000Z",
  page: "/",
  viewport: "1x1",
  comment,
  selectedText: null,
  scope: "element",
  targets: [],
  status: "acknowledged",
  waitingFor: null,
  thread: [{ from: "agent", text: answer, at: "" }],
  install: null,
})

beforeEach(async () => {
  server = http.createServer((request, response) => {
    if (request.url === "/away") response.writeHead(302, { location: "http://example.invalid/" })
    else response.setHeader("content-type", "text/html")
    response.end(
      "<head><title>x</title></head><p>Run <code>npx a &amp;&amp; b</code></p><script>1</script>",
    )
  })
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  site = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
afterEach(() => {
  server.closeAllConnections()
  server.close()
})

test("reads a page of a site in the note as text", async () => {
  expect(await readPage(note(`Use ${site}/a.`), `${site}/b`)).toBe("Run npx a && b")
})

test("refuses other sites, also after a redirect or when only the agent named them", async () => {
  await expect(readPage(note("Use this", site), site)).rejects.toThrow("Only pages of sites")
  await expect(readPage(note(site), "file:///etc/passwd")).rejects.toThrow("Only pages of sites")
  await expect(readPage(note(site), `${site}/away`)).rejects.toThrow("not example.invalid")
})
