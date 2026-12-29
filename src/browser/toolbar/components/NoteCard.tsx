import { useStore } from "@nanostores/react"
import { cn } from "cn"
import { ChevronDownIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { actions } from "../../../shared/actions.ts"
import type { Message, Note } from "../../../shared/note.ts"
import { hasDraft } from "../stores/drafts.ts"
import { frameName, role } from "../stores/editor.ts"
import { viewFile } from "../stores/files.ts"
import { $folded, foldNote } from "../stores/folding.ts"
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
  const opened = useStore($openNote)
  const openedAt = opened?.id === note.id ? opened.at : null
  const card = useRef<HTMLLIElement>(null)
  // Only when its pin is clicked: the owner may scroll away from it after that.
  useEffect(() => {
    if (openedAt) card.current?.scrollIntoView({ block: "nearest" })
  }, [openedAt])
  const { label, sign, color } = lookOf(note)
  const [target] = note.targets
  const isClosed = note.status === "resolved" || note.status === "dismissed"
  const folded = useStore($folded)[note.id] ?? isClosed
  const source = target?.source ?? target?.inside
  return (
    <li
      ref={card}
      className={cn("grid grid-cols-1 gap-2 border-b p-3 last:border-b-0", openedAt && "bg-card")}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-expanded={!folded}
          onClick={() => foldNote(note.id, !folded)}
          className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronDownIcon className={cn("size-3.5", folded && "-rotate-90 rtl:rotate-90")} />
          <Badge className={cn("text-background", color)}>
            {sign} {t.status[label]}
          </Badge>
        </button>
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
      <p dir="auto" className={folded ? "truncate" : "break-words whitespace-pre-wrap"}>
        {note.comment}
      </p>
      {!folded && <Unfolded note={note} elsewhere={elsewhere} />}
    </li>
  )
}

function Unfolded({ note, elsewhere }: { note: Note; elsewhere: boolean }) {
  const t = useTexts()
  const [replying, setReplying] = useState(() => hasDraft(note.id))
  const [target] = note.targets
  return (
    <>
      {elsewhere && (
        <a
          href={note.page}
          target={role === "editor" ? frameName : undefined}
          className="text-xs underline"
        >
          {note.page}
        </a>
      )}
      {note.scope === "component" && target?.component && (
        <p className="text-xs text-muted-foreground">{t.forEvery(target.component.slot)}</p>
      )}
      <Thread thread={note.thread} toAnswer={isQuestion(note)} />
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
    </>
  )
}

/** About what three lines hold. */
const short = 110

/** The start of the last message, or all of a question, until the owner wants to read the rest. */
function Thread({ thread, toAnswer }: { thread: Message[]; toAnswer: boolean }) {
  const t = useTexts()
  const [all, setAll] = useState(false)
  const last = thread.at(-1)
  if (!last) return null
  const isLong = !toAnswer && (last.text.length > short || last.text.includes("\n"))
  return (
    <>
      {(all ? thread : [last]).map((message) => (
        <p
          key={message.at + message.from}
          className={cn(
            "border-s-2 ps-2 break-words text-muted-foreground",
            all || toAnswer ? "whitespace-pre-wrap" : "line-clamp-3",
          )}
        >
          <b className="text-foreground">{message.from === "agent" ? t.agent : t.you}</b>{" "}
          <bdi>{message.text}</bdi>
        </p>
      ))}
      {(isLong || thread.length > 1) && (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll(!all)}
          className="cursor-pointer justify-self-start rounded-md text-xs text-muted-foreground underline outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          {all ? t.showLess : t.showAll}
          {!all && thread.length > 1 && ` (${thread.length})`}
        </button>
      )}
    </>
  )
}
