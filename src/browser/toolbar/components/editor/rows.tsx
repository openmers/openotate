import { cn } from "cn"
import type { ReactNode } from "react"
import type { Option } from "../../page/styleGroups.ts"
import { useTexts } from "../../stores/language.ts"

const field =
  "h-7 w-full min-w-0 rounded-md border bg-card px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
const grid = "grid grid-cols-[92px_1fr] items-center gap-2"

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-1.5 border-t px-3 py-3">
      <h3 className="pb-1 text-xs font-semibold text-muted-foreground">{title}</h3>
      {children}
    </section>
  )
}

function Label({ label, hint }: { label: string; hint?: string | undefined }) {
  return (
    <span className="truncate text-xs" title={label}>
      {label} {hint && <code className="text-muted-foreground">{hint}</code>}
    </span>
  )
}

type RowProps = {
  label: string
  /** The screen the value is for. */
  hint?: string | undefined
  value: string | null
}

type SelectProps = RowProps & {
  options: { value: string; label: string }[]
  choose: (value: string | null) => void
  /** Says that there is no value; left out where there always is one. */
  none?: string
}

export function SelectRow({ label, hint, value, options, choose, none }: SelectProps) {
  const t = useTexts()
  const known = options.some((option) => option.value === value)
  return (
    <label className={grid}>
      <Label label={label} hint={hint} />
      <select
        value={value ?? ""}
        onChange={(event) => choose(event.target.value || null)}
        className={field}
      >
        {(none || value === null) && (
          <option value="" disabled={!none}>
            {none ?? t.byCode}
          </option>
        )}
        {value !== null && !known && <option value={value}>{value}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

type TextProps = RowProps & { save: (value: string) => void }

/** Saves on Enter or when the owner goes on to something else. */
export function TextRow({ label, value, save }: TextProps) {
  const t = useTexts()
  return (
    <label className={grid}>
      <Label label={label} />
      <input
        dir="auto"
        defaultValue={value ?? ""}
        disabled={value === null}
        placeholder={value === null ? t.byCode : undefined}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) event.currentTarget.blur()
          if (event.key !== "Escape") return
          event.currentTarget.value = value ?? ""
          event.currentTarget.blur()
        }}
        onBlur={(event) => {
          if (event.target.value !== (value ?? "")) save(event.target.value)
        }}
        className={field}
      />
    </label>
  )
}

type ColorProps = RowProps & {
  colors: Option[]
  choose: (className: string | null) => void
  none: string
}

/** The colors of the theme; opened by the one that is chosen. */
export function ColorRow({ label, hint, value, colors, choose, none }: ColorProps) {
  const chosen = colors.find(({ className }) => className === value?.replace(/\/.*/, ""))
  return (
    <details className="group">
      <summary className={cn(grid, "cursor-pointer list-none rounded-md outline-none")}>
        <Label label={label} hint={hint} />
        <span className={cn(field, "flex items-center gap-2 group-focus-within:ring-2 ring-ring")}>
          {chosen && <Swatch color={chosen.value} />}
          <span className="truncate">{chosen?.label ?? value ?? none}</span>
        </span>
      </summary>
      <div className="flex flex-wrap gap-1 py-2">
        {value && (
          <button
            type="button"
            onClick={() => choose(null)}
            className="h-6 cursor-pointer rounded border px-2 text-xs outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
          >
            {none}
          </button>
        )}
        {colors.map(({ className, label, value: color }) => (
          <button
            key={className}
            type="button"
            aria-label={label}
            title={label}
            aria-pressed={className === chosen?.className}
            onClick={() => choose(className)}
            className="cursor-pointer rounded outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:ring-2 aria-pressed:ring-pick"
          >
            <Swatch color={color} large />
          </button>
        ))}
      </div>
    </details>
  )
}

/** The editor lies over a page of the site, so the variables of its theme are known here too. */
export function Swatch({ color, large }: { color: string | undefined; large?: boolean }) {
  return (
    <span
      style={{ background: color }}
      className={cn("block shrink-0 rounded border", large ? "size-6" : "size-4")}
    />
  )
}
