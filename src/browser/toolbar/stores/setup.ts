import type { ToolbarServerHelpers } from "astro/runtime/client/dev-toolbar/helpers.js"
import { atom, computed } from "nanostores"
import { editorFor, type Setup } from "../../../shared/setup.ts"
import { $editing } from "./editing.ts"
import { $device, $trying, role } from "./editor.ts"
import { $page } from "./notes.ts"

/** How the Astro config sets the editor up; `null` until the dev server says it. */
export const $setup = atom<Setup | null>(null)
/** The editor for the page that is shown. */
export const $editor = computed(
  [$setup, $page],
  (setup, page) => (setup && editorFor(setup, page)) ?? null,
)

export function connectSetup(server: ToolbarServerHelpers): void {
  server.on<Setup>("openotate:setup", (setup) => {
    // It comes again whenever a page is opened.
    if (JSON.stringify(setup) !== JSON.stringify($setup.get())) $setup.set(setup)
  })
  if (role !== "editor") return
  // What was chosen before must not stay when this editor has no button to change it.
  $editor.subscribe((editor) => {
    if (!editor) return
    const { clicks, topBar } = editor
    const [first = "note"] = clicks
    const now = $trying.get() ? "try" : $editing.get() ? "text" : "note"
    if (!topBar?.includes("clicks") || !clicks.includes(now)) {
      $editing.set(first === "text")
      $trying.set(first === "try")
    }
    if (!topBar?.includes("sizes")) $device.set("full")
  })
}
