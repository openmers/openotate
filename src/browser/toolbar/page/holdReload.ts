import type { ToolbarServerHelpers } from "astro/runtime/client/dev-toolbar/helpers.js"
import type { FullReloadPayload } from "vite"
import { isInWork } from "../../../shared/note.ts"
import { role } from "../stores/editor.ts"
import { $notes } from "../stores/notes.ts"

/** An agent that stopped halfway must not hide an error forever. */
const longest = 60_000

let typing = false
let held = false
let giveUp: ReturnType<typeof setTimeout> | undefined

const agentWorks = () => $notes.get().some(isInWork)

/**
 * Keeps a change of the code from loading the page again while a text is typed on it, and while the
 * page is broken between two edits of an agent.
 */
export function connectReloads(server: ToolbarServerHelpers): void {
  // The editor itself never loads again for a change.
  if (role === "editor") return
  server.on<FullReloadPayload>("vite:beforeFullReload", (payload) => {
    if (!typing && !agentWorks()) return
    hold()
    // Vite reloads for a path that ends in `.html` only when that is the open page.
    payload.path = "/openotate-held.html"
    catchUp()
  })
  server.on("vite:error", () => {
    if (!agentWorks()) return
    hold()
    // Vite shows the error right after this.
    setTimeout(() => document.querySelector("vite-error-overlay")?.remove())
  })
  $notes.listen((_, before) => {
    if (before?.some(isInWork)) catchUp()
  })
}

function hold(): void {
  held = true
  clearTimeout(giveUp)
  giveUp = setTimeout(() => {
    if (!typing) location.reload()
  }, longest)
}

export function setTyping(on: boolean): void {
  typing = on
}

/** Loads the page again if that was held back, once nothing is typed and an agent left it whole. */
export async function catchUp(): Promise<void> {
  if (!held || typing) return
  if (agentWorks() && !(await isWhole())) return
  if (!typing) location.reload()
}

/** Whether the dev server can draw the page with the code as it is now. */
async function isWhole(): Promise<boolean> {
  try {
    const response = await fetch(location.href)
    // An error after the first part of the page has status 200, and Astro ends the page with this.
    return response.ok && !/\/@vite\/client"><\/script>\s*$/.test(await response.text())
  } catch {
    return false
  }
}
