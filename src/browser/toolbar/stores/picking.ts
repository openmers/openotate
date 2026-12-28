import { atom } from "nanostores"
import type { NewNote } from "../../../shared/note.ts"
import { describeElement } from "../page/describeElement.ts"
import { addNote, currentPage } from "./notes.ts"

/** The element under the pointer, or the one the arrow keys moved to. */
export const $hovered = atom<Element | null>(null)
/** The elements a note is being written about; empty when none is. */
export const $picked = atom<readonly Element[]>([])
/** The note opened from its pin. */
export const $openNote = atom<string | null>(null)

export function pick(element: Element): void {
  $picked.set([element])
  $hovered.set(null)
}

export function cancelPick(): void {
  $picked.set([])
}

export function savePick(comment: string, scope: NewNote["scope"]): void {
  addNote({
    page: currentPage(),
    viewport: `${innerWidth}x${innerHeight}`,
    comment,
    scope,
    targets: $picked.get().map(describeElement),
  })
  cancelPick()
}
