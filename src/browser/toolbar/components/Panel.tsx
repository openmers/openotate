import { useStore } from "@nanostores/react"
import { $frozen, toggleFrozen } from "../stores/freezing.ts"
import { $error, $notes, $page, removeNotes } from "../stores/notes.ts"
import { NoteCard } from "./NoteCard.tsx"
import { Button } from "./ui/button.tsx"

/** All notes, those of this page first. */
export function Panel() {
  const notes = useStore($notes)
  const page = useStore($page)
  const frozen = useStore($frozen)
  const error = useStore($error)
  const here = notes.filter((note) => note.page === page)
  const elsewhere = notes.filter((note) => note.page !== page)
  const closed = notes.filter((note) => note.status === "resolved" || note.status === "dismissed")
  return (
    <aside
      aria-label="Notes"
      className="pointer-events-auto fixed right-4 bottom-16 flex max-h-[60vh] w-80 flex-col rounded-lg border bg-background shadow-xl"
    >
      <header className="flex h-10 items-center justify-between border-b px-3">
        <h2 className="mr-auto font-semibold">Notes</h2>
        <Button size="xs" variant="ghost" aria-pressed={frozen} onClick={toggleFrozen}>
          {frozen ? "Play animations" : "Pause animations"}
        </Button>
        {closed.length > 0 && (
          <Button
            size="xs"
            variant="ghost"
            onClick={() => removeNotes(closed.map((note) => note.id))}
          >
            Clear {closed.length} closed
          </Button>
        )}
      </header>
      {error && (
        <p role="alert" className="border-b px-3 py-2 text-destructive">
          {error}
        </p>
      )}
      {notes.length === 0 ? (
        <p className="p-3 text-muted-foreground">
          Click an element to leave a note. ↑ and ↓ choose the element around or inside it.
        </p>
      ) : (
        <ul className="overflow-y-auto overscroll-contain">
          {[...here, ...elsewhere].map((note) => (
            <NoteCard key={note.id} note={note} elsewhere={note.page !== page} />
          ))}
        </ul>
      )}
    </aside>
  )
}
