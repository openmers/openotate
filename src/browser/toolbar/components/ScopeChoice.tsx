/** Asks whether a note is about one use of a shadcn component or about the component. */
export function ScopeChoice({ slot }: { slot: string }) {
  return (
    <fieldset className="flex gap-3 text-xs">
      <legend className="sr-only">What to change</legend>
      <label className="flex items-center gap-1.5">
        <input type="radio" name="scope" value="element" defaultChecked className="accent-pick" />
        Only here
      </label>
      <label className="flex items-center gap-1.5">
        <input type="radio" name="scope" value="component" className="accent-pick" />
        Every {slot}
      </label>
    </fieldset>
  )
}
