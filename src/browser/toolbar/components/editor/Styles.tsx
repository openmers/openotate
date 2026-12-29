import { useStore } from "@nanostores/react"
import type { ElementEdit } from "../../../../shared/style.ts"
import { currentOf, restyle, type StyleGroup, styleGroups } from "../../page/styleGroups.ts"
import { $frame } from "../../stores/editor.ts"
import { $siteChanges } from "../../stores/inspecting.ts"
import { useTexts } from "../../stores/language.ts"
import { $theme } from "../../stores/styling.ts"
import { ColorRow, Section, SelectRow } from "./rows.tsx"

type Props = {
  element: Element
  change: (label: string, edit: ElementEdit["change"]) => void
}

/** The styles of the element, to choose from the names of the site's theme. */
export function Styles({ element, change }: Props) {
  const t = useTexts()
  useStore($siteChanges)
  const theme = useStore($theme)
  const site = useStore($frame)?.contentWindow
  if (theme === undefined) return null
  if (theme === null) return <p className="p-3 text-xs text-muted-foreground">{t.noTheme}</p>
  const screens = theme.screens
    .filter(({ value }) => site?.matchMedia(`(min-width: ${value})`).matches)
    .map(({ name }) => name)
  const classes = [...element.classList]
  const row = (group: StyleGroup) => {
    const current = currentOf(group, classes, screens)
    const label = t.styles[group.name]
    const props = {
      label,
      hint: current?.screen ? `${current.screen}:` : undefined,
      value: current?.className ?? null,
      choose: (next: string | null) => change(label, restyle(group, classes, current, next)),
    }
    return group.options[0]?.value === undefined ? (
      <SelectRow
        key={group.name}
        {...props}
        none={t.none}
        options={group.options.map(({ className, label }) => ({ value: className, label }))}
      />
    ) : (
      <ColorRow key={group.name} {...props} none={t.none} colors={group.options} />
    )
  }
  return <Section title={t.fromTheme}>{styleGroups(theme).map(row)}</Section>
}
