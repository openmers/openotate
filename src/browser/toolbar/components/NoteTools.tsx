import { useStore } from "@nanostores/react"
import { CheckIcon, CopyIcon, Trash2Icon } from "lucide-react"
import { useState } from "react"
import type { Note } from "../../../shared/note.ts"
import { toMarkdown } from "../../../shared/toMarkdown.ts"
import { useTexts } from "../stores/language.ts"
import { $notes, removeNotes } from "../stores/notes.ts"
import { Button } from "./ui/button.tsx"

const isClosed = (note: Note) => note.status === "resolved" || note.status === "dismissed"

/** What can be done with all notes at once. */
export function NoteTools() {
  const t = useTexts()
  const notes = useStore($notes)
  const closed = notes.filter(isClosed)
  const open = notes.filter((note) => !isClosed(note))
  const [copied, setCopied] = useState(false)
  return (
    <>
      {open.length > 0 && (
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label={copied ? t.copied : t.copy}
          title={t.copy}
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
          aria-label={t.clear}
          title={t.clear}
          onClick={() => removeNotes(closed.map((note) => note.id))}
        >
          <Trash2Icon />
        </Button>
      )}
    </>
  )
}
