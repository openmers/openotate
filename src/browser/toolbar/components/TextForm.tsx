import type { KeyboardEvent, ReactNode } from "react"
import { Button } from "./ui/button.tsx"
import { Textarea } from "./ui/textarea.tsx"

type Props = {
  label: string
  submit: string
  onSubmit: (text: string, data: FormData) => void
  onCancel: () => void
  /** More fields; their values are in `data`. */
  children?: ReactNode
}

/** One text field. Enter sends, Shift+Enter starts a new line. */
export function TextForm({ label, submit, onSubmit, onCancel, children }: Props) {
  const send = (data: FormData) => {
    const text = String(data.get("text")).trim()
    if (text) onSubmit(text, data)
  }
  return (
    <form action={send} className="grid gap-2">
      <Textarea
        name="text"
        aria-label={label}
        placeholder={label}
        required
        autoFocus
        onKeyDown={sendOnEnter}
        className="max-h-48"
      />
      {children}
      <div className="flex justify-end gap-2">
        <Button type="button" size="xs" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="xs">
          {submit}
        </Button>
      </div>
    </form>
  )
}

function sendOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (event.key !== "Enter" || event.shiftKey) return
  event.preventDefault()
  // Enter also accepts a suggestion of an input method. Safari then says 229 instead of isComposing.
  if (event.nativeEvent.isComposing || event.keyCode === 229) return
  event.currentTarget.form?.requestSubmit()
}
