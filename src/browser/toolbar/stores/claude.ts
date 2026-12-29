import type { ToolbarServerHelpers } from "astro/runtime/client/dev-toolbar/helpers.js"
import { atom } from "nanostores"
import type { ClaudeState } from "../../../shared/protocol.ts"
import { request } from "./notes.ts"

/** Whether the dev server starts Claude Code for the notes; it decides, for all open pages. */
export const $claude = atom<ClaudeState>({
  on: false,
  working: false,
  error: null,
  installs: false,
})

export function connectClaude(server: ToolbarServerHelpers): void {
  server.on<ClaudeState>("openotate:claude", (state) => $claude.set(state))
}

export const turnClaude = (on: boolean): void => request("openotate:claude", { on })
export const allowInstalls = (on: boolean): void => request("openotate:installs", { on })
