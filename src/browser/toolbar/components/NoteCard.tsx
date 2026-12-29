import { useStore } from "@nanostores/react"
import { cn } from "cn"
import { useState } from "react"
import { actions } from "../../../shared/actions.ts"
import type { Note } from "../../../shared/note.ts"
import { hasDraft } from "../stores/drafts.ts"
import { actOnNote, openInEditor, removeNotes } from "../stores/notes.ts"
import { $openNote } from "../stores/picking.ts"
import { isQuestion, lookOf } from "./status.ts"
import { TextForm } from "./TextForm.tsx"
import { Badge } from "./ui/badge.tsx"
import { Button } from "./ui/button.tsx"

export function NoteCard({ note, elsewhere }: { note: Note; elsewhere: boolean }) {
  const [replying, setReplying] = useState(() => hasDraft(note.id))
  const open = useStore($openNote) === note.id
  const { label, sign, color } = lookOf(note)
  const [target] = note.targets
  const source = target?.source ?? target?.inside
  return (
    <li
      ref={(card) => {
        if (open) card?.scrollIntoView({ block: "nearest" })
      }}
      className={cn("grid grid-cols-1 gap-2 border-b p-3 last:border-b-0", open && "bg-card")}
    >
      <div className="flex items-center gap-2">
        <Badge className={cn("text-background", color)}>
          {sign} {label}
        </Badge>
        {source ? (
          <button
            type="button"
            title={`Open ${source} in the editor`}
            onClick={() => openInEditor(source)}
            className="cursor-pointer truncate font-mono text-xs text-muted-foreground hover:underline"
          >
            {source}
          </button>
        ) : (
          <span className="font-mono text-xs text-muted-foreground">{target?.tag}</span>
        )}
      </div>
      {elsewhere && (
        <a href={note.page} className="text-xs underline">
          {note.page}
        </a>
      )}
      <p className="break-words whitespace-pre-wrap">{note.comment}</p>
      {note.scope === "component" && target?.component && (
        <p className="text-xs text-muted-foreground">For every {target.component.slot}</p>
      )}
      {note.thread.map((message) => (
        <p
          key={message.at + message.from}
          className="border-l-2 pl-2 break-words whitespace-pre-wrap text-muted-foreground"
        >
          <b className="text-foreground">{message.from === "agent" ? "Agent" : "You"}</b>{" "}
          {message.text}
        </p>
      ))}
      {replying ? (
        <TextForm
          draft={note.id}
          label="Reply to the agent"
          submit="Reply"
          onCancel={() => setReplying(false)}
          onSubmit={(text) => {
            actOnNote(note.id, "reply", text)
            setReplying(false)
          }}
        />
      ) : (
        <div className="flex gap-1">
          {note.status in actions.resolve.to && (
            <Button
              size="xs"
              variant={note.status === "feedback" ? "default" : "secondary"}
              onClick={() => actOnNote(note.id, "resolve")}
            >
              Resolve
            </Button>
          )}
          <Button
            size="xs"
            variant={isQuestion(note) ? "default" : "ghost"}
            onClick={() => setReplying(true)}
          >
            Reply
          </Button>
          <Button size="xs" variant="ghost" onClick={() => removeNotes([note.id])}>
            Delete
          </Button>
        </div>
      )}
    </li>
  )
}
