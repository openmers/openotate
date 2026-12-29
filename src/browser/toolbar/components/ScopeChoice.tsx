import { useTexts } from "../stores/language.ts"

/** Asks whether a note is about one use of a shadcn component or about the component. */
export function ScopeChoice({ slot }: { slot: string }) {
  const t = useTexts()
  return (
    <fieldset className="flex gap-3 text-xs">
      <legend className="sr-only">{t.whatToChange}</legend>
      <label className="flex items-center gap-1.5">
        <input type="radio" name="scope" value="element" defaultChecked className="accent-pick" />
        {t.onlyHere}
      </label>
      <label className="flex items-center gap-1.5">
        <input type="radio" name="scope" value="component" className="accent-pick" />
        {t.every(slot)}
      </label>
    </fieldset>
  )
}
