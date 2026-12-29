import { useStore } from "@nanostores/react"
import { componentOf } from "../page/describeElement.ts"
import { sourceOf } from "../page/source.ts"
import { newNote } from "../stores/drafts.ts"
import { useTexts } from "../stores/language.ts"
import { $selectedText, cancelPick, savePick } from "../stores/picking.ts"
import { ScopeChoice } from "./ScopeChoice.tsx"
import { TextForm } from "./TextForm.tsx"

const width = 300
const height = 260

/** Where a new note is written, next to the element it is about. */
export function Composer({ anchor, count }: { anchor: Element; count: number }) {
  const t = useTexts()
  const selectedText = useStore($selectedText)
  const component = componentOf(anchor)
  const box = anchor.getBoundingClientRect()
  const below = box.bottom + 8
  const left = Math.max(8, Math.min(box.left, innerWidth - width - 8))
  const top = Math.max(8, below + height < innerHeight ? below : innerHeight - height - 8)
  return (
    <section
      aria-label={t.newNote}
      style={{ left, top, width }}
      className="pointer-events-auto fixed grid gap-2 rounded-lg border bg-background p-3 shadow-xl"
    >
      <p dir="ltr" className="truncate text-start font-mono text-xs text-muted-foreground">
        {sourceOf(anchor) ?? anchor.localName}
      </p>
      {selectedText && (
        <blockquote className="line-clamp-2 border-s-2 ps-2 text-muted-foreground">
          {selectedText}
        </blockquote>
      )}
      <p className="text-xs text-muted-foreground">
        {count > 1 ? t.elements(count) : t.addElements}
      </p>
      <TextForm
        draft={newNote}
        label={t.whatChange}
        submit={t.addNote}
        onSubmit={(text, data) =>
          savePick(text, data.get("scope") === "component" ? "component" : "element")
        }
        onCancel={cancelPick}
      >
        {component && <ScopeChoice slot={component.slot} />}
      </TextForm>
    </section>
  )
}
