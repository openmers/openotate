import type { ToolbarServerHelpers } from "astro/runtime/client/dev-toolbar/helpers.js"
import { atom } from "nanostores"
import type { ToToolbar } from "../../../shared/protocol.ts"
import type { ThemeVariable } from "../../../shared/theme.ts"

/** The values of the site's own theme; `null` until they are read. */
export const $theme = atom<ThemeVariable[] | null>(null)

export function connectTheme(server: ToolbarServerHelpers): void {
  server.on<ToToolbar["openotate:theme"]>("openotate:theme", ({ variables }) =>
    $theme.set(variables),
  )
}
