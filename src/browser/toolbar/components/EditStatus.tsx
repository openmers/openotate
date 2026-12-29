import { useStore } from "@nanostores/react"
import { $unwritten, choosePlace } from "../stores/editing.ts"
import { useTexts } from "../stores/language.ts"

/** How to change a text, or what is needed to finish the last change. */
export function EditStatus() {
  const t = useTexts()
  const unwritten = useStore($unwritten)
  if (unwritten?.kind === "empty") {
    return (
      <p role="alert" className="border-b px-3 py-2 text-destructive">
        {t.cannotBeEmpty}
      </p>
    )
  }
  if (unwritten?.kind !== "choose") {
    return (
      <p role="status" className="border-b px-3 py-2 text-muted-foreground">
        {unwritten ? t.editBecameNote : t.editHelp}
      </p>
    )
  }
  const { change, places } = unwritten
  return (
    <section aria-label={t.choosePlace} className="grid min-h-0 border-b">
      <p className="px-3 pt-2">{t.whichPlace(change.edit.before, places.length)}</p>
      <ul className="max-h-48 overflow-y-auto overscroll-contain p-1">
        {places.map(({ place, code }) => (
          <li key={place}>
            <button
              type="button"
              dir="ltr"
              className="w-full rounded-md px-2 py-1 text-left font-mono text-xs outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => choosePlace(change, place)}
            >
              <span className="block truncate text-muted-foreground">{place}</span>
              <span className="block truncate">{code}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
