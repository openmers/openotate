type Props = { label: string; value: string; save: (value: string) => void }

/** Saves on Enter or when the owner goes on to something else. */
export function TextRow({ label, value, save }: Props) {
  return (
    <label className="grid grid-cols-[92px_1fr] items-center gap-2">
      <span className="truncate text-xs" title={label}>
        {label}
      </span>
      <input
        dir="auto"
        defaultValue={value}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) event.currentTarget.blur()
          if (event.key !== "Escape") return
          event.currentTarget.value = value
          event.currentTarget.blur()
        }}
        onBlur={(event) => {
          if (event.target.value !== value) save(event.target.value)
        }}
        className="h-7 w-full min-w-0 rounded-md border bg-card px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
    </label>
  )
}

/** The editor lies over a page of the site, so the variables of its theme are known here too. */
export function Swatch({ color }: { color: string }) {
  return <span style={{ background: color }} className="block size-4 shrink-0 rounded border" />
}
