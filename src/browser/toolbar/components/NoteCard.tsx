import { useStore } from "@nanostores/react"
import { cn } from "cn"
import { useState } from "react"
import { actions } from "../../../shared/actions.ts"
import type { Note } from "../../../shared/note.ts"
import { hasDraft } from "../stores/drafts.ts"
import { frameName, role } from "../stores/editor.ts"
import { viewFile } from "../stores/files.ts"
import { useTexts } from "../stores/language.ts"
import { actOnNote, removeNotes } from "../stores/notes.ts"
import { $openNote } from "../stores/picking.ts"
import { InstallRequest } from "./InstallRequest.tsx"
import { isQuestion, lookOf } from "./status.ts"
import { TextForm } from "./TextForm.tsx"
import { Badge } from "./ui/badge.tsx"
import { Button } from "./ui/button.tsx"

export function NoteCard({ note, elsewhere }: { note: Note; elsewhere: boolean }) {
  const t = useTexts()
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
          {sign} {t.status[label]}
        </Badge>
        {source ? (
          <button
            type="button"
            dir="ltr"
            title={t.showFile(source)}
            onClick={() => viewFile(source)}
            className="cursor-pointer truncate font-mono text-xs text-muted-foreground hover:underline"
          >
            {source}
          </button>
        ) : (
          <span className="font-mono text-xs text-muted-foreground">{target?.tag}</span>
        )}
      </div>
      {elsewhere && (
        <a
          href={note.page}
          target={role === "editor" ? frameName : undefined}
          className="text-xs underline"
        >
          {note.page}
        </a>
      )}
      <p dir="auto" className="break-words whitespace-pre-wrap">
        {note.comment}
      </p>
      {note.scope === "component" && target?.component && (
        <p className="text-xs text-muted-foreground">{t.forEvery(target.component.slot)}</p>
      )}
      {note.thread.map((message) => (
        <p
          key={message.at + message.from}
          className="border-s-2 ps-2 break-words whitespace-pre-wrap text-muted-foreground"
        >
          <b className="text-foreground">{message.from === "agent" ? t.agent : t.you}</b>{" "}
          <bdi>{message.text}</bdi>
        </p>
      ))}
      {note.install && <InstallRequest id={note.id} install={note.install} />}
      {replying ? (
        <TextForm
          draft={note.id}
          label={t.replyToAgent}
          submit={t.reply}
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
              {t.resolve}
            </Button>
          )}
          <Button
            size="xs"
            variant={isQuestion(note) ? "default" : "ghost"}
            onClick={() => setReplying(true)}
          >
            {t.reply}
          </Button>
          <Button size="xs" variant="ghost" onClick={() => removeNotes([note.id])}>
            {t.remove}
          </Button>
        </div>
      )}
    </li>
  )
}
