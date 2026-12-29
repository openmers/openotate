import { useStore } from "@nanostores/react"
import {
  BlocksIcon,
  FilesIcon,
  HistoryIcon,
  LayersIcon,
  type LucideIcon,
  MessageSquareIcon,
  PaletteIcon,
  SettingsIcon,
} from "lucide-react"
import { useTexts } from "../../stores/language.ts"
import { $view, type View } from "../../stores/view.ts"
import { Changes } from "../Changes.tsx"
import { Messages } from "../Messages.tsx"
import { NoteTools } from "../NoteTools.tsx"
import { Settings } from "../Settings.tsx"
import { Button } from "../ui/button.tsx"
import { Chat } from "./Chat.tsx"
import { Components } from "./Components.tsx"
import { Layers } from "./Layers.tsx"
import { Pages } from "./Pages.tsx"
import { ThemeEditor } from "./ThemeEditor.tsx"

const icons: Record<View, LucideIcon> = {
  components: BlocksIcon,
  layers: LayersIcon,
  notes: MessageSquareIcon,
  pages: FilesIcon,
  theme: PaletteIcon,
  changes: HistoryIcon,
  settings: SettingsIcon,
}

/** Everything the panel has, with components and pages, beside the site. */
export function Side() {
  const t = useTexts()
  const view = useStore($view)
  return (
    <div className="flex min-h-0">
      <nav aria-label={t.editor} className="flex w-11 flex-col items-center gap-2 py-2">
        {(Object.keys(icons) as View[]).map((name) => {
          const Icon = icons[name]
          return (
            <Button
              key={name}
              size="icon-sm"
              variant={view === name ? "secondary" : "ghost"}
              aria-label={t[name]}
              title={t[name]}
              aria-current={view === name}
              onClick={() => $view.set(name)}
              className="last:mt-auto"
            >
              <Icon />
            </Button>
          )
        })}
      </nav>
      <aside aria-label={t[view]} className="flex w-76 flex-col">
        <header className="flex h-10 shrink-0 items-center gap-1 px-3">
          <h2 className="me-auto font-semibold">{t[view]}</h2>
          {view === "notes" && <NoteTools />}
        </header>
        <Messages />
        {view === "components" && <Components />}
        {view === "layers" && <Layers />}
        {view === "notes" && <Chat />}
        {view === "pages" && <Pages />}
        {view === "theme" && <ThemeEditor />}
        {view === "changes" && <Changes />}
        {view === "settings" && <Settings />}
      </aside>
    </div>
  )
}
