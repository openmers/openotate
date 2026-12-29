import type { IncomingMessage, ServerResponse } from "node:http"
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js"
import type { Installer } from "../install/installer.ts"
import type { NoteStore } from "../store/NoteStore.ts"
import { createMcpServer } from "./createMcpServer.ts"
import { isLocalRequest } from "./isLocalRequest.ts"

/** Answers MCP over HTTP. Every request gets its own server, so an agent can reconnect any time. */
export function mcpMiddleware(
  store: NoteStore,
  installer: Installer,
  onError: (error: unknown) => void,
) {
  return async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    if (!isLocalRequest(request)) return refuse(response, 403, "Only for programs on this computer")
    if (request.method !== "POST") return refuse(response, 405, "Use POST")

    const server = createMcpServer(store, installer)
    const transport = new StreamableHTTPServerTransport({ enableJsonResponse: true })
    response.on("close", () => void server.close())
    try {
      await server.connect(transport)
      await transport.handleRequest(request, response)
    } catch (error) {
      onError(error)
      if (!response.headersSent) refuse(response, 500, "Openotate failed, see the dev server log")
    }
  }
}

function refuse(response: ServerResponse, status: number, message: string): void {
  response.writeHead(status, { "content-type": "text/plain" }).end(`${message}\n`)
}
