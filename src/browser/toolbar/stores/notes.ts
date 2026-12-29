import type { ToolbarServerHelpers } from "astro/runtime/client/dev-toolbar/helpers.js"
import { atom, computed, type ReadableAtom } from "nanostores"
import type { OwnerAction } from "../../../shared/actions.ts"
import type { NewNote, Note } from "../../../shared/note.ts"
import type { ToServer, ToToolbar } from "../../../shared/protocol.ts"

export const $notes = atom<readonly Note[]>([])
export const $error = atom<string | null>(null)
/** Whether a new note is on its way to the dev server and back; its details take a moment. */
export const $saving = atom(false)
export const $page = atom(currentPage())
export const $pageNotes: ReadableAtom<readonly Note[]> = computed([$notes, $page], (notes, page) =>
  notes.filter((note) => note.page === page),
)

let send: <K extends keyof ToServer>(event: K, payload: ToServer[K]) => void = () => {}

/** Fills the notes from the dev server; it sends all of them again after every change. */
export function connectNotes(server: ToolbarServerHelpers): void {
  send = server.send
  const on = <K extends keyof ToToolbar>(event: K, handle: (payload: ToToolbar[K]) => void) =>
    server.on(event, handle)
  on("openotate:notes", ({ notes }) => {
    $notes.set(notes)
    $saving.set(false)
  })
  on("openotate:error", ({ message }) => {
    $error.set(message)
    $saving.set(false)
  })
  send("openotate:hello", {})
  // Also fires for Astro's view transitions, which change the page without loading it.
  navigation.addEventListener("currententrychange", () => $page.set(currentPage()))
}

export function currentPage(): string {
  return location.pathname + location.search
}

/** An error stays until the owner does something else; notes also change when the agent works. */
export const request: typeof send = (event, payload) => {
  $error.set(null)
  send(event, payload)
}

export function addNote(note: NewNote): void {
  $saving.set(true)
  request("openotate:add", note)
}
export const actOnNote = (id: string, action: OwnerAction, text?: string): void =>
  request("openotate:act", { id, action, text })
export const removeNotes = (ids: string[]): void => request("openotate:remove", { ids })
/** Opens `file:line:column` in the editor of this computer. */
export const openInEditor = (source: string): void => request("openotate:open", { source })
export const answerInstall = (id: string, yes: boolean): void =>
  request("openotate:install", { id, yes })
