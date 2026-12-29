import type { KeyboardEvent, ReactNode } from "react"
import { dropDraft, restoreDraft, saveDraft } from "../stores/drafts.ts"
import { useTexts } from "../stores/language.ts"
import { Button } from "./ui/button.tsx"
import { Textarea } from "./ui/textarea.tsx"

type Props = {
  /** Names the draft, which is kept until the text is sent or the form canceled. */
  draft: string
  label: string
  submit: string
  onSubmit: (text: string, data: FormData) => void
  /** Without it the form is always there: no cancel, and it does not take the focus. */
  onCancel?: () => void
  /** More fields; their values are in `data`. */
  children?: ReactNode
}

/** One text field. Enter sends, Shift+Enter starts a new line. */
export function TextForm({ draft, label, submit, onSubmit, onCancel, children }: Props) {
  const t = useTexts()
  const send = (data: FormData) => {
    const text = String(data.get("text")).trim()
    if (!text) return
    dropDraft(draft)
    onSubmit(text, data)
  }
  return (
    <form
      action={send}
      ref={(form) => {
        if (form) restoreDraft(draft, form)
      }}
      onInput={(event) => saveDraft(draft, event.currentTarget)}
      className="grid gap-2"
    >
      <Textarea
        name="text"
        dir="auto"
        aria-label={label}
        placeholder={label}
        required
        autoFocus={onCancel !== undefined}
        onKeyDown={sendOnEnter}
        className="max-h-48"
      />
      {children}
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button
            type="button"
            size="xs"
            variant="ghost"
            onClick={() => {
              dropDraft(draft)
              onCancel()
            }}
          >
            {t.cancel}
          </Button>
        )}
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
