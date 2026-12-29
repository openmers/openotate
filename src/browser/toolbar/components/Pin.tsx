import { cn } from "cn"
import type { Note } from "../../../shared/note.ts"
import { findTarget } from "../page/findTarget.ts"
import { follow } from "../page/follow.ts"
import { role } from "../stores/editor.ts"
import { foldNote } from "../stores/folding.ts"
import { useTexts } from "../stores/language.ts"
import { $openNote } from "../stores/picking.ts"
import { $view } from "../stores/view.ts"
import { lookOf } from "./status.ts"

/** Marks the element of a note on the page; hidden while the element is not there. */
export function Pin({ note, number }: { note: Note; number: number }) {
  const t = useTexts()
  const { label, sign, color } = lookOf(note)
  const [target] = note.targets
  return (
    <button
      type="button"
      aria-label={t.pin(number, t.status[label], note.comment)}
      onClick={() => {
        $openNote.set({ id: note.id, at: Date.now() })
        foldNote(note.id, false)
        if (role === "site") $view.set("notes")
      }}
      ref={(pin) => {
        if (!pin || !target) return
        return follow(
          () => findTarget(target),
          (box) => {
            pin.hidden = !box
            if (box) pin.style.translate = `${box.right - 12}px ${box.top - 12}px`
          },
        )
      }}
      className={cn(
        "pointer-events-auto fixed top-0 left-0 grid size-6 cursor-pointer place-items-center rounded-full border-2 border-background text-xs font-bold text-background shadow-md hover:scale-110 focus-visible:ring-[3px] focus-visible:ring-ring/50 [&[hidden]]:hidden",
        color,
      )}
    >
      {sign}
    </button>
  )
}
