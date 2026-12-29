import { useStore } from "@nanostores/react"
import {
  CheckIcon,
  CopyIcon,
  HistoryIcon,
  PauseIcon,
  PencilIcon,
  PlayIcon,
  SettingsIcon,
  Trash2Icon,
} from "lucide-react"
import { type CSSProperties, type ReactNode, useState } from "react"
import type { Note } from "../../../shared/note.ts"
import { toMarkdown } from "../../../shared/toMarkdown.ts"
import { dragPanel } from "../page/dragPanel.ts"
import { $claude } from "../stores/claude.ts"
import { $editing, toggleEditing } from "../stores/editing.ts"
import { $frozen, toggleFrozen } from "../stores/freezing.ts"
import { useTexts } from "../stores/language.ts"
import { $error, $notes, $page, $saving, removeNotes } from "../stores/notes.ts"
import { $place, type Place } from "../stores/place.ts"
import { $view, type View } from "../stores/view.ts"
import { Changes } from "./Changes.tsx"
import { EditStatus } from "./EditStatus.tsx"
import { NoteCard } from "./NoteCard.tsx"
import { Settings } from "./Settings.tsx"
import { Button } from "./ui/button.tsx"

/** All notes, those of this page first. */
export function Panel() {
  const t = useTexts()
  const notes = useStore($notes)
  const claude = useStore($claude)
  const page = useStore($page)
  const view = useStore($view)
  const place = useStore($place)
  const frozen = useStore($frozen)
  const editing = useStore($editing)
  const error = useStore($error) ?? claude.error
  const saving = useStore($saving)
  const here = notes.filter((note) => note.page === page)
  const elsewhere = notes.filter((note) => note.page !== page)
  const isClosed = (note: Note) => note.status === "resolved" || note.status === "dismissed"
  const closed = notes.filter(isClosed)
  const open = notes.filter((note) => !isClosed(note))
  const [copied, setCopied] = useState(false)
  return (
    <aside
      aria-label={t.notes}
      style={styleOf(place)}
      className="pointer-events-auto fixed flex flex-col rounded-lg border bg-background shadow-xl"
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: moving is a convenience, nothing needs it */}
      <header
        draggable
        onDragStart={({ nativeEvent, currentTarget }) => {
          const panel = currentTarget.closest("aside")
          if (panel) dragPanel(nativeEvent, panel)
        }}
        className="flex h-10 shrink-0 cursor-grab active:cursor-grabbing items-center gap-1 border-b px-3"
      >
        <h2 className="me-auto truncate font-semibold">{t.notes}</h2>
        <Button
          size="xs"
          variant={editing ? "default" : "ghost"}
          aria-pressed={editing}
          onClick={toggleEditing}
        >
          <PencilIcon />
          {t.editText}
        </Button>
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label={frozen ? t.play : t.pause}
          title={frozen ? t.play : t.pause}
          onClick={toggleFrozen}
        >
          {frozen ? <PlayIcon /> : <PauseIcon />}
        </Button>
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
        <ViewButton view="changes" label={t.changes}>
          <HistoryIcon />
        </ViewButton>
        <ViewButton view="settings" label={t.settings}>
          <SettingsIcon />
        </ViewButton>
      </header>
      {view === "settings" && <Settings />}
      {editing && <EditStatus />}
      {error && (
        <p role="alert" className="border-b px-3 py-2 text-destructive">
          {error}
        </p>
      )}
      {saving && (
        <p role="status" className="border-b px-3 py-2 text-muted-foreground">
          {t.adding}
        </p>
      )}
      {claude.working && (
        <p role="status" className="border-b px-3 py-2 text-muted-foreground">
          {t.claudeWorks}
        </p>
      )}
      {view === "changes" ? (
        <Changes />
      ) : notes.length === 0 ? (
        !editing && <p className="p-3 text-muted-foreground">{t.empty}</p>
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

const width = 352

/** Inside the window, also when that is smaller than it was. */
function styleOf(place: Place | null): CSSProperties {
  const { side, distance } = place ?? { side: "bottom", distance: 64 }
  const room = `max(8px, min(${distance}px, 50vh))`
  return {
    width,
    [side]: room,
    maxHeight: `min(60vh, 100vh - ${room} - 8px)`,
    ...(place ? { left: `max(8px, min(${place.left}px, 100vw - ${width + 8}px))` } : { right: 16 }),
  }
}

function ViewButton(props: { view: View; label: string; children: ReactNode }) {
  const open = useStore($view) === props.view
  return (
    <Button
      size="icon-xs"
      variant={open ? "default" : "ghost"}
      aria-label={props.label}
      title={props.label}
      aria-expanded={open}
      onClick={() => $view.set(open ? "notes" : props.view)}
    >
      {props.children}
    </Button>
  )
}
