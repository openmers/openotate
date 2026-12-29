import type { ToolbarServerHelpers } from "astro/runtime/client/dev-toolbar/helpers.js"
import { atom } from "nanostores"
import type { ToToolbar } from "../../../shared/protocol.ts"
import type { ElementCode, ElementEdit, Theme } from "../../../shared/style.ts"
import { sayInSite } from "./editor.ts"
import { restyleInSite } from "./inspecting.ts"
import { request } from "./notes.ts"

/** The site's Tailwind theme: `undefined` until it is read, `null` when there is none. */
export const $theme = atom<Theme | null | undefined>()
export const $code = atom<ElementCode | null>(null)
/** Whether the last change became a note, because the code has no plain value there. */
export const $becameNote = atom(false)

/** Changes sent to the dev server that it did not answer yet, with the note for an agent. */
const sent = new Map<string, { element: Element; comment: string }>()

export function connectStyling(server: ToolbarServerHelpers): void {
  server.on<ToToolbar["openotate:theme"]>("openotate:theme", ({ theme }) => $theme.set(theme))
  server.on<ElementCode>("openotate:inspected", (code) => $code.set(code))
  server.on<ToToolbar["openotate:changed"]>("openotate:changed", ({ id, written }) => {
    const change = sent.get(id)
    sent.delete(id)
    if (!change || written) return
    $becameNote.set(true)
    sayInSite(change.comment, change.element)
  })
}

export function readCode(source: string, slot: string | null): void {
  request("openotate:theme", {})
  request("openotate:inspect", { source, slot })
}

/** Writes a change in the code; when it cannot be written there it becomes a note with `comment`. */
export function changeElement(
  element: Element,
  source: string,
  change: ElementEdit["change"],
  comment: string,
): void {
  $becameNote.set(false)
  restyleInSite()
  const id = crypto.randomUUID()
  sent.set(id, { element, comment })
  request("openotate:change", { id, source, change })
}
