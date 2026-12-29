import { useStore } from "@nanostores/react"
import { CheckIcon, CopyIcon, PauseIcon, PencilIcon, PlayIcon, Trash2Icon } from "lucide-react"
import { useState } from "react"
import type { Note } from "../../../shared/note.ts"
import { toMarkdown } from "../../../shared/toMarkdown.ts"
import { $editing, toggleEditing } from "../stores/editing.ts"
import { $frozen, toggleFrozen } from "../stores/freezing.ts"
import { $error, $notes, $page, $saving, removeNotes } from "../stores/notes.ts"
import { EditStatus } from "./EditStatus.tsx"
import { NoteCard } from "./NoteCard.tsx"
import { Button } from "./ui/button.tsx"

/** All notes, those of this page first. */
export function Panel() {
  const notes = useStore($notes)
  const page = useStore($page)
  const frozen = useStore($frozen)
  const editing = useStore($editing)
  const error = useStore($error)
  const saving = useStore($saving)
  const here = notes.filter((note) => note.page === page)
  const elsewhere = notes.filter((note) => note.page !== page)
  const isClosed = (note: Note) => note.status === "resolved" || note.status === "dismissed"
  const closed = notes.filter(isClosed)
  const open = notes.filter((note) => !isClosed(note))
  const [copied, setCopied] = useState(false)
  return (
    <aside
      aria-label="Notes"
      className="pointer-events-auto fixed right-4 bottom-16 flex max-h-[60vh] w-80 flex-col rounded-lg border bg-background shadow-xl"
    >
      <header className="flex h-10 shrink-0 items-center gap-1 border-b px-3">
        <h2 className="mr-auto font-semibold">Notes</h2>
        <Button
          size="xs"
          variant={editing ? "default" : "ghost"}
          aria-pressed={editing}
          onClick={toggleEditing}
        >
          <PencilIcon />
          Edit text
        </Button>
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label={frozen ? "Play animations" : "Pause animations"}
          title={frozen ? "Play animations" : "Pause animations"}
          onClick={toggleFrozen}
        >
          {frozen ? <PlayIcon /> : <PauseIcon />}
        </Button>
        {open.length > 0 && (
          <Button
            size="icon-xs"
            variant="ghost"
            aria-label={copied ? "Copied" : "Copy open notes"}
            title="Copy open notes"
            onClick={async () => {
              await navigator.clipboard.writeText(toMarkdown(open))
              setCopied(true)
              setTimeout(() => setCopied(false), 1500)
            }}
          >
            {copied ? <CheckIcon /> : <CopyIcon />}
          </Button>
        )}
        {closed.length > 0 && (
          <Button
            size="icon-xs"
            variant="ghost"
            aria-label="Clear closed notes"
            title="Clear closed notes"
            onClick={() => removeNotes(closed.map((note) => note.id))}
          >
            <Trash2Icon />
          </Button>
        )}
      </header>
      {editing && <EditStatus />}
      {error && (
        <p role="alert" className="border-b px-3 py-2 text-destructive">
          {error}
        </p>
      )}
      {saving && (
        <p role="status" className="border-b px-3 py-2 text-muted-foreground">
          Adding the note…
        </p>
      )}
      {notes.length === 0 ? (
        !editing && (
          <p className="p-3 text-muted-foreground">
            Click an element to leave a note. ↑ and ↓ choose the element around or inside it.
          </p>
        )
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
