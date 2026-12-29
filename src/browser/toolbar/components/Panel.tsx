import { useStore } from "@nanostores/react"
import { HistoryIcon, PauseIcon, PencilIcon, PlayIcon, SettingsIcon } from "lucide-react"
import type { CSSProperties, ReactNode } from "react"
import { dragPanel } from "../page/dragPanel.ts"
import { $editing, toggleEditing } from "../stores/editing.ts"
import { $frozen, toggleFrozen } from "../stores/freezing.ts"
import { useTexts } from "../stores/language.ts"
import { $place, type Place } from "../stores/place.ts"
import { $view, type View } from "../stores/view.ts"
import { Changes } from "./Changes.tsx"
import { EditStatus } from "./EditStatus.tsx"
import { Messages } from "./Messages.tsx"
import { NoteList } from "./NoteList.tsx"
import { NoteTools } from "./NoteTools.tsx"
import { Settings } from "./Settings.tsx"
import { Button } from "./ui/button.tsx"

/** All notes, those of this page first. */
export function Panel() {
  const t = useTexts()
  const view = useStore($view)
  const place = useStore($place)
  const frozen = useStore($frozen)
  const editing = useStore($editing)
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
        <NoteTools />
        <ViewButton view="changes" label={t.changes}>
          <HistoryIcon />
        </ViewButton>
        <ViewButton view="settings" label={t.settings}>
          <SettingsIcon />
        </ViewButton>
      </header>
      {view === "settings" && <Settings />}
      {editing && <EditStatus />}
      <Messages />
      {view === "changes" ? <Changes /> : <NoteList quiet={editing} />}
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
