import { useStore } from "@nanostores/react"
import { useTexts } from "../stores/language.ts"
import { $notes, $page } from "../stores/notes.ts"
import { NoteCard } from "./NoteCard.tsx"

/** All notes, those of this page first and the newest on top. `quiet` leaves out how to make the first one. */
export function NoteList({ quiet }: { quiet: boolean }) {
  const t = useTexts()
  const notes = useStore($notes)
  const page = useStore($page)
  if (notes.length === 0) {
    return quiet ? null : <p className="p-3 text-muted-foreground">{t.empty}</p>
  }
  const newest = notes.toReversed()
  const here = newest.filter((note) => note.page === page)
  const elsewhere = newest.filter((note) => note.page !== page)
  return (
    <ul className="overflow-y-auto overscroll-contain">
      {[...here, ...elsewhere].map((note, index) => (
        <NoteCard key={note.id} note={note} elsewhere={note.page !== page} first={index === 0} />
      ))}
    </ul>
  )
}
