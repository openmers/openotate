import type { ToolbarServerHelpers } from "astro/runtime/client/dev-toolbar/helpers.js"
import type { FullReloadPayload } from "vite"

let typing = false
let held = false

/** Keeps a change of the code from loading the page again while a text is typed on it. */
export function connectReloads(server: ToolbarServerHelpers): void {
  server.on<FullReloadPayload>("vite:beforeFullReload", (payload) => {
    if (!typing) return
    held = true
    // Vite reloads for a path that ends in `.html` only when that is the open page.
    payload.path = "/openotate-typing.html"
  })
}

export function setTyping(on: boolean): void {
  typing = on
}

/** Loads the page again if that was held back; once what was typed is saved or given up. */
export function catchUp(): void {
  if (held && !typing) location.reload()
}
