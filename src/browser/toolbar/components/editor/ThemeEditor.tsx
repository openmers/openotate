import { useStore } from "@nanostores/react"
import { useEffect, useState } from "react"
import type { ThemeVariable } from "../../../../shared/style.ts"
import { readColor, writeColor } from "../../page/colors.ts"
import { countingValue, endPreview, previewVariable } from "../../page/previewVariable.ts"
import { $changes } from "../../stores/changes.ts"
import { $frame } from "../../stores/editor.ts"
import { useTexts } from "../../stores/language.ts"
import { $error, request } from "../../stores/notes.ts"
import { $theme } from "../../stores/styling.ts"
import { Swatch, TextRow } from "./rows.tsx"

type Value = ThemeVariable["values"][number]

/** The colors of the site's theme and how round its corners are, written in its style sheet. */
export function ThemeEditor() {
  const t = useTexts()
  const theme = useStore($theme)
  const changes = useStore($changes)
  // biome-ignore lint/correctness/useExhaustiveDependencies: a change, also an undone one, can be about the theme
  useEffect(() => request("openotate:theme", {}), [changes])
  if (theme === undefined) return <p className="p-3 text-muted-foreground">{t.loading}</p>
  if (!theme?.variables.length) return <p className="p-3 text-muted-foreground">{t.noTheme}</p>
  return (
    <div className="overflow-y-auto overscroll-contain px-3 pb-3">
      <p className="pb-2 text-xs text-muted-foreground">{t.themeHelp}</p>
      {theme.variables.map((variable) => (
        <VariableRow key={variable.name} variable={variable} />
      ))}
    </div>
  )
}

function VariableRow({ variable }: { variable: ThemeVariable }) {
  const [open, setOpen] = useState(false)
  const { name, color, values } = variable
  return (
    <details onToggle={(event) => setOpen(event.currentTarget.open)} className="border-t">
      <summary className="flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="me-auto truncate text-xs">{name}</span>
        {values.map((value) =>
          color ? (
            <Swatch key={keyOf(value)} color={value.value} />
          ) : (
            <code key={keyOf(value)} className="text-xs text-muted-foreground">
              {value.value}
            </code>
          ),
        )}
      </summary>
      {open && (
        <div className="grid gap-1.5 pb-3">
          {values.map((value) => (
            <ValueRow key={keyOf(value)} variable={variable} value={value} />
          ))}
        </div>
      )}
    </details>
  )
}

const keyOf = ({ file, block }: Value) => `${file} ${block}`

function ValueRow({ variable, value: place }: { variable: ThemeVariable; value: Value }) {
  const t = useTexts()
  const { name, variable: cssName, color, values } = variable
  const { file, block, value } = place
  const property = color ? "color" : "border-radius"
  const picked = color ? readColor(value) : null
  /** Shows the value on the page, when this is the one that counts there now. */
  const preview = (next: string): Window | null => {
    const site = $frame.get()?.contentWindow
    if (!site || countingValue(values, site) !== place) return null
    previewVariable(site, cssName, next)
    return site
  }
  const save = (next: string) => {
    // A theme can also hold only the numbers of a color, which is no value of its own.
    if (CSS.supports(property, value) && !CSS.supports(property, next)) {
      $error.set(t.notAValue(next))
      return
    }
    if (next === value) return
    const site = preview(next)
    if (site) endPreview(site, cssName, next)
    request("openotate:setVariable", { file, block, variable: cssName, value: next })
  }
  return (
    <div className="flex items-center gap-2">
      {picked && (
        <input
          key={value}
          type="color"
          aria-label={t.pickColor(name, block)}
          title={t.pickColor(name, block)}
          defaultValue={picked.hex}
          onInput={(event) => {
            const hex = event.currentTarget.value
            const next = writeColor(hex, value)
            const site = preview(next)
            // Given up with Escape: the browser goes back to the color it had.
            if (site && hex === picked.hex) endPreview(site, cssName, next)
          }}
          ref={(input) => {
            // React's `onChange` comes with every step; the browser's comes once a color is chosen.
            const choose = () => input && save(writeColor(input.value, value))
            input?.addEventListener("change", choose)
            return () => input?.removeEventListener("change", choose)
          }}
          className="h-7 w-8 shrink-0 cursor-pointer rounded-md border bg-card p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      )}
      <div className="min-w-0 flex-1">
        <TextRow key={value} label={block} value={value} save={(next) => save(next.trim())} />
      </div>
    </div>
  )
}
