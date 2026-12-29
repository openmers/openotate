import type { ToolbarServerHelpers } from "astro/runtime/client/dev-toolbar/helpers.js"
import { atom } from "nanostores"
import type { Change } from "../../../shared/change.ts"
import type { ToToolbar } from "../../../shared/protocol.ts"
import { request } from "./notes.ts"

/** The newest first. */
export const $changes = atom<readonly Change[]>([])

export function connectChanges(server: ToolbarServerHelpers): void {
  server.on<ToToolbar["openotate:changes"]>("openotate:changes", ({ changes }) =>
    $changes.set(changes),
  )
}

export const undoChange = (id: string): void => request("openotate:undo", { id })
