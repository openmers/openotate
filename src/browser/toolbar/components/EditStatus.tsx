import { useStore } from "@nanostores/react"
import { $unwritten, choosePlace } from "../stores/editing.ts"

/** How to change a text, or what is needed to finish the last change. */
export function EditStatus() {
  const unwritten = useStore($unwritten)
  if (unwritten?.kind !== "choose") {
    return (
      <p role="status" className="border-b px-3 py-2 text-muted-foreground">
        {unwritten
          ? "The code does not have this text as it is here, so it is now a note for your agent."
          : "Click a text and type. Enter saves it in your code, Escape cancels."}
      </p>
    )
  }
  const { change, places } = unwritten
  return (
    <section aria-label="Choose the place" className="grid min-h-0 border-b">
      <p className="px-3 pt-2">
        “{change.edit.before}” is written in {places.length} places. Which one is it?
      </p>
      <ul className="max-h-48 overflow-y-auto overscroll-contain p-1">
        {places.map(({ place, code }) => (
          <li key={place}>
            <button
              type="button"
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
