import type { ToolbarServerHelpers } from "astro/runtime/client/dev-toolbar/helpers.js"
import { atom } from "nanostores"
import type { ShownFile, ToToolbar } from "../../../shared/protocol.ts"
import { request } from "./notes.ts"

/** The file the owner looks at, and the line it is about. */
export const $viewed = atom<{ file: string; line: number | null } | null>(null)
/** Its code, `null` until the dev server sends it. */
export const $shown = atom<ShownFile | null>(null)
export const $files = atom<readonly string[]>([])

export function connectFiles(server: ToolbarServerHelpers): void {
  server.on<ToToolbar["openotate:files"]>("openotate:files", ({ files }) => $files.set(files))
  server.on<ShownFile>("openotate:shown", (shown) => {
    // The answer goes to every open page.
    if (shown.file === $viewed.get()?.file) $shown.set(shown)
  })
}

/** Opens `file` or `file:line:column` in the viewer. */
export function viewFile(source: string): void {
  const [, file = source, line] = /^(.+?):(\d+):\d+$/.exec(source) ?? []
  if (!$viewed.get()) request("openotate:files", {})
  if ($shown.get()?.file !== file || !$viewed.get()) $shown.set(null)
  $viewed.set({ file, line: line ? Number(line) : null })
  request("openotate:show", { file })
}

export const closeViewer = (): void => $viewed.set(null)
