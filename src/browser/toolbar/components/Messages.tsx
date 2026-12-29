import { useStore } from "@nanostores/react"
import { $claude } from "../stores/claude.ts"
import { useTexts } from "../stores/language.ts"
import { $error, $saving } from "../stores/notes.ts"

/** What went wrong and what is going on. */
export function Messages() {
  const t = useTexts()
  const claude = useStore($claude)
  const error = useStore($error) ?? claude.error
  const saving = useStore($saving)
  return (
    <>
      {error && (
        <p role="alert" className="border-b px-3 py-2 text-destructive">
          {error}
        </p>
      )}
      {saving && (
        <p role="status" className="border-b px-3 py-2 text-muted-foreground">
          {t.adding}
        </p>
      )}
      {claude.working && (
        <p role="status" className="border-b px-3 py-2 text-muted-foreground">
          {t.claudeWorks}
        </p>
      )}
    </>
  )
}
