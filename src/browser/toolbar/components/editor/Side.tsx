import { useStore } from "@nanostores/react"
import {
  BlocksIcon,
  FilesIcon,
  HistoryIcon,
  LayersIcon,
  type LucideIcon,
  MessageSquareIcon,
  PaletteIcon,
  PuzzleIcon,
  SettingsIcon,
} from "lucide-react"
import type { ReactNode } from "react"
import { type SidePart, sideParts } from "../../../../shared/setup.ts"
import { useTexts } from "../../stores/language.ts"
import { $setup } from "../../stores/setup.ts"
import { $view } from "../../stores/view.ts"
import { Changes } from "../Changes.tsx"
import { Messages } from "../Messages.tsx"
import { NoteTools } from "../NoteTools.tsx"
import { Settings } from "../Settings.tsx"
import { Button } from "../ui/button.tsx"
import { Chat } from "./Chat.tsx"
import { Components } from "./Components.tsx"
import { Layers } from "./Layers.tsx"
import { OwnPanel } from "./OwnPanel.tsx"
import { Pages } from "./Pages.tsx"
import { ThemeEditor } from "./ThemeEditor.tsx"

const own: Record<SidePart, { icon: LucideIcon; content: ReactNode }> = {
  components: { icon: BlocksIcon, content: <Components /> },
  layers: { icon: LayersIcon, content: <Layers /> },
  notes: { icon: MessageSquareIcon, content: <Chat /> },
  pages: { icon: FilesIcon, content: <Pages /> },
  theme: { icon: PaletteIcon, content: <ThemeEditor /> },
  changes: { icon: HistoryIcon, content: <Changes /> },
  settings: { icon: SettingsIcon, content: <Settings /> },
}
const isOwn = (name: string): name is SidePart => (sideParts as readonly string[]).includes(name)

/** Everything the panel has, with components, pages and the panels of the site, beside the site. */
export function Side({ parts }: { parts: string[] }) {
  const t = useTexts()
  const chosen = useStore($view)
  const panels = useStore($setup)?.panels ?? []
  const [first = "notes"] = parts
  const view = parts.includes(chosen) ? chosen : first
  const titleOf = (name: string) => (isOwn(name) ? t[name] : name)
  const panel = panels.find(({ name }) => name === view)
  return (
    <div className="flex min-h-0">
      {parts.length > 1 && (
        <nav aria-label={t.editor} className="flex w-11 flex-col items-center gap-2 py-2">
          {parts.map((name) => (
            <Button
              key={name}
              size="icon-sm"
              variant={view === name ? "secondary" : "ghost"}
              aria-label={titleOf(name)}
              title={titleOf(name)}
              aria-current={view === name}
              onClick={() => $view.set(name)}
              className={name === "settings" ? "last:mt-auto" : undefined}
            >
              <PartIcon name={name} svg={panels.find((one) => one.name === name)?.icon} />
            </Button>
          ))}
        </nav>
      )}
      <aside aria-label={titleOf(view)} className="flex w-76 flex-col">
        <header className="flex h-10 shrink-0 items-center gap-1 px-3">
          <h2 className="me-auto font-semibold">{titleOf(view)}</h2>
          {view === "notes" && <NoteTools />}
        </header>
        <Messages />
        {isOwn(view) ? own[view].content : panel && <OwnPanel address={panel.address} />}
      </aside>
    </div>
  )
}

function PartIcon({ name, svg }: { name: string; svg: string | null | undefined }) {
  const Icon = isOwn(name) ? own[name].icon : PuzzleIcon
  if (!svg) return <Icon />
  // biome-ignore lint/security/noDangerouslySetInnerHtml: it is from the site's own Astro config
  return <span className="contents" dangerouslySetInnerHTML={{ __html: svg }} />
}
