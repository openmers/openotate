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
import type { Click, EditorSetup, TopBarPart } from "../../../../shared/setup.ts"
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

const clickIcons: Record<Click, LucideIcon> = {
  note: MousePointer2Icon,
  text: TypeIcon,
  try: EyeIcon,
}

type Props = { editor: EditorSetup; parts: TopBarPart[]; scale: number }

/** What a click in the site does, and how large the site is. */
export function TopBar({ editor, parts, scale }: Props) {
  const t = useTexts()
  const page = useStore($page)
  const device = useStore($device)
  const trying = useStore($trying)
  const editing = useStore($editing)
  const click: Click = trying ? "try" : editing ? "text" : "note"
  const clickLabels: Record<Click, string> = {
    note: t.leaveNotes,
    text: t.editText,
    try: t.trySite,
  }
  return (
    <header className="grid h-11 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 px-3">
      <p className="flex min-w-0 items-center gap-2">
        <b>{editor.name ?? "Openotate"}</b>
        {parts.includes("page") && (
          <bdi dir="ltr" className="truncate font-mono text-xs text-muted-foreground">
            {page}
          </bdi>
        )}
      </p>
      {parts.includes("clicks") ? (
        <fieldset aria-label={t.onClick} className="flex gap-1 rounded-lg bg-card p-1">
          {editor.clicks.map((name) => (
            <Choice
              key={name}
              icon={clickIcons[name]}
              label={clickLabels[name]}
              on={click === name}
              choose={() => {
                $editing.set(name === "text")
                $trying.set(name === "try")
              }}
            />
          ))}
        </fieldset>
      ) : (
        <span />
      )}
      <div className="flex items-center justify-end gap-1">
        {parts.includes("sizes") && (
          <>
            {" "}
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
          </>
        )}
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
