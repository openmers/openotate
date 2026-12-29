import { atom } from "nanostores"
import type { NewNote } from "../../../shared/note.ts"
import { describeElement } from "../page/describeElement.ts"
import { dropDraft, newNote } from "./drafts.ts"
import { addNote, currentPage } from "./notes.ts"
import { sharedAtom } from "./shared.ts"

/** The element under the pointer, or the one the arrow keys moved to. */
export const $hovered = atom<Element | null>(null)
/** The elements a note is being written about; empty when none is. */
export const $picked = atom<readonly Element[]>([])
/** The text that was selected when the first element was picked. */
export const $selectedText = atom<string | null>(null)
/** The note opened from its pin, and when: the same pin can be clicked again. */
export const $openNote = sharedAtom<{ id: string; at: number } | null>("openNote", null)

export function pick(element: Element): void {
  $selectedText.set(getSelection()?.toString().trim().slice(0, 1000) || null)
  $picked.set([element])
  $hovered.set(null)
}

/** Adds the element to the note being written, or takes it out again. */
export function togglePick(element: Element): void {
  const picked = $picked.get()
  if (picked.length === 0) pick(element)
  else if (picked.includes(element)) $picked.set(picked.filter((other) => other !== element))
  else $picked.set([...picked, element])
}

export function cancelPick(): void {
  dropDraft(newNote)
  $picked.set([])
}

export function savePick(comment: string, scope: NewNote["scope"]): void {
  addNote({
    page: currentPage(),
    viewport: `${innerWidth}x${innerHeight}`,
    comment,
    selectedText: $selectedText.get(),
    scope,
    targets: $picked.get().map(describeElement),
  })
  cancelPick()
}
