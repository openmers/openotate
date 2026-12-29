import type { Target } from "../../../shared/note.ts"
import { describeElement } from "../page/describeElement.ts"
import { findAgain } from "../page/findAgain.ts"
import { dropDraft, newNote } from "./drafts.ts"
import { currentPage } from "./notes.ts"
import { $picked, $selectedText } from "./picking.ts"

const key = "openotate:picked"
type Kept = { page: string; selectedText: string | null; targets: Target[] }

/** Picks the elements of a note that was being written when the page reloaded, and keeps new ones. */
export function keepPicked(): void {
  const saved = sessionStorage.getItem(key)
  if (saved) {
    const { page, selectedText, targets }: Kept = JSON.parse(saved)
    if (page === currentPage()) {
      $selectedText.set(selectedText)
      // When none is found the text stays, for the element that is picked next.
      $picked.set(targets.map(findAgain).filter((element) => element !== null))
      showMoved()
    } else dropDraft(newNote)
  }
  $picked.subscribe((picked) => {
    if (picked.length === 0) {
      sessionStorage.removeItem(key)
      return
    }
    const targets = picked.map(describeElement)
    const kept: Kept = { page: currentPage(), selectedText: $selectedText.get(), targets }
    sessionStorage.setItem(key, JSON.stringify(kept))
  })
}

const movedKey = "openotate:moved"

/** Has the page show the chosen element once it is loaded again with the element's new place. */
export const rememberMove = (): void => sessionStorage.setItem(movedKey, String(Date.now()))

function showMoved(): void {
  const at = Number(sessionStorage.getItem(movedKey))
  sessionStorage.removeItem(movedKey)
  // React shows a move without loading the page; a later load has nothing to do with it.
  if (Date.now() - at > 10_000) return
  const show = () => $picked.get()[0]?.scrollIntoView({ block: "nearest", behavior: "instant" })
  // After the page is back at where it was scrolled to.
  if (document.readyState === "complete") requestAnimationFrame(show)
  else addEventListener("load", () => requestAnimationFrame(show), { once: true })
}
