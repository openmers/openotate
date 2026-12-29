import { useStore } from "@nanostores/react"
import { cn } from "cn"
import { ChevronDownIcon, Undo2Icon } from "lucide-react"
import { useState } from "react"
import type { Change, FileChange, Hunk } from "../../../shared/change.ts"
import { $changes, undoChange } from "../stores/changes.ts"
import { $language, useTexts } from "../stores/language.ts"
import { openInEditor } from "../stores/notes.ts"
import { Button } from "./ui/button.tsx"

/** Everything that was changed in the code, each with a button to undo only that. */
export function Changes() {
  const t = useTexts()
  const changes = useStore($changes)
  if (changes.length === 0) return <p className="p-3 text-muted-foreground">{t.noChanges}</p>
  return (
    <ul aria-label={t.changes} className="overflow-y-auto overscroll-contain">
      {changes.map((change) => (
        <ChangeCard key={change.id} change={change} />
      ))}
    </ul>
  )
}

function ChangeCard({ change }: { change: Change }) {
  const t = useTexts()
  const language = useStore($language)
  // Without a note only the code tells what it was.
  const [open, setOpen] = useState(!change.note)
  const undone = change.state === "undone"
  const time = new Date(change.at).toLocaleString(language, {
    dateStyle: "short",
    timeStyle: "short",
  })
  return (
    <li className="grid grid-cols-1 gap-2 border-b p-3 last:border-b-0">
      <div className="flex h-6 items-center gap-2">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="me-auto flex cursor-pointer items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronDownIcon className={cn("size-3.5", !open && "-rotate-90 rtl:rotate-90")} />
          <b className="font-medium">{change.by === "agent" ? t.agent : t.you}</b>
          <time dateTime={change.at} className="text-xs text-muted-foreground">
            {time}
          </time>
        </button>
        {undone ? (
          <span className="text-xs text-muted-foreground">{t.undone}</span>
        ) : (
          <Button size="xs" variant="secondary" onClick={() => undoChange(change.id)}>
            <Undo2Icon />
            {t.undo}
          </Button>
        )}
      </div>
      {change.note && (
        <p dir="auto" className="break-words whitespace-pre-wrap">
          {change.note}
        </p>
      )}
      {change.state === "blocked" && (
        <p role="alert" className="text-destructive">
          {t.undoBlocked}
        </p>
      )}
      <div className={cn("grid grid-cols-1 gap-2", undone && "opacity-50")}>
        {change.files.map((file) => (
          <FileDiff key={file.file} change={file} open={open} />
        ))}
      </div>
    </li>
  )
}

function FileDiff({ change, open }: { change: FileChange; open: boolean }) {
  const t = useTexts()
  return (
    <div dir="ltr" className="grid grid-cols-1 gap-1 font-mono text-xs">
      <button
        type="button"
        title={t.openInEditor(change.file)}
        onClick={() => openInEditor(change.file)}
        className="cursor-pointer truncate text-start text-muted-foreground hover:underline"
      >
        {change.file}
      </button>
      {open && (
        <div className="max-h-40 overflow-y-auto rounded-md bg-card">
          {change.kind === "changed" ? (
            change.hunks.map((hunk, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: the pieces of a change stay as they are
              <HunkLines key={index} hunk={hunk} />
            ))
          ) : (
            <p className="px-2 py-1 font-sans">
              {change.kind === "created" ? t.created : t.deleted}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

/** The whole lines a piece is in, as they were and as they became. */
function HunkLines({ hunk }: { hunk: Hunk }) {
  const start = hunk.left.slice(hunk.left.lastIndexOf("\n") + 1)
  const [end = ""] = hunk.right.split("\n")
  const line = (text: string) => (start + text + end).trim()
  const [before, after] = [line(hunk.before), line(hunk.after)]
  const look = "px-2 py-0.5 break-words whitespace-pre-wrap"
  return (
    <>
      {before && <del className={cn("block bg-removed no-underline", look)}>- {before}</del>}
      {after && <ins className={cn("block bg-added no-underline", look)}>+ {after}</ins>}
    </>
  )
}
