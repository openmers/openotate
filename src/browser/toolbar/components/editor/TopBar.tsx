import { useStore } from "@nanostores/react"
import {
  EyeIcon,
  type LucideIcon,
  MaximizeIcon,
  MonitorIcon,
  MousePointer2Icon,
  SmartphoneIcon,
  TabletIcon,
  TypeIcon,
  XIcon,
} from "lucide-react"
import { $editing } from "../../stores/editing.ts"
import { $device, $trying, type Device, turnEditor } from "../../stores/editor.ts"
import { useTexts } from "../../stores/language.ts"
import { $page } from "../../stores/notes.ts"
import { Button } from "../ui/button.tsx"

const deviceIcons: Record<Device, LucideIcon> = {
  full: MaximizeIcon,
  desktop: MonitorIcon,
  tablet: TabletIcon,
  phone: SmartphoneIcon,
}

/** What a click in the site does, and how large the site is. */
export function TopBar({ scale }: { scale: number }) {
  const t = useTexts()
  const page = useStore($page)
  const device = useStore($device)
  const trying = useStore($trying)
  const editing = useStore($editing)
  const set = (next: { trying: boolean; editing: boolean }) => {
    $editing.set(next.editing)
    $trying.set(next.trying)
  }
  return (
    <header className="col-span-2 grid h-11 grid-cols-[1fr_auto_1fr] items-center gap-3 px-3">
      <p className="flex min-w-0 items-center gap-2">
        <b>Openotate</b>
        <bdi dir="ltr" className="truncate font-mono text-xs text-muted-foreground">
          {page}
        </bdi>
      </p>
      <fieldset aria-label={t.onClick} className="flex gap-1 rounded-lg bg-card p-1">
        <Choice
          icon={MousePointer2Icon}
          label={t.leaveNotes}
          on={!trying && !editing}
          choose={() => set({ trying: false, editing: false })}
        />
        <Choice
          icon={TypeIcon}
          label={t.editText}
          on={!trying && editing}
          choose={() => set({ trying: false, editing: true })}
        />
        <Choice
          icon={EyeIcon}
          label={t.trySite}
          on={trying}
          choose={() => set({ trying: true, editing: false })}
        />
      </fieldset>
      <div className="flex items-center justify-end gap-1">
        <span className="me-1 text-xs text-muted-foreground tabular-nums">
          {Math.round(scale * 100)}%
        </span>
        {(Object.keys(deviceIcons) as Device[]).map((name) => (
          <Choice
            key={name}
            icon={deviceIcons[name]}
            label={t.devices[name]}
            on={device === name}
            choose={() => $device.set(name)}
          />
        ))}
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label={t.leaveEditor}
          title={t.leaveEditor}
          onClick={() => turnEditor(false)}
        >
          <XIcon />
        </Button>
      </div>
    </header>
  )
}

type ChoiceProps = { icon: LucideIcon; label: string; on: boolean; choose: () => void }

function Choice({ icon: Icon, label, on, choose }: ChoiceProps) {
  return (
    <Button
      size="icon-xs"
      variant={on ? "default" : "ghost"}
      aria-label={label}
      title={label}
      aria-pressed={on}
      onClick={choose}
    >
      <Icon />
    </Button>
  )
}
