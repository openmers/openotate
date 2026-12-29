import { cn } from "cn"
import type { Install } from "../../../shared/note.ts"
import { useTexts } from "../stores/language.ts"
import { answerInstall } from "../stores/notes.ts"
import { Button } from "./ui/button.tsx"

/** What the agent wants to install for a note, with the owner's answer or how it went. */
export function InstallRequest({ id, install }: { id: string; install: Install }) {
  const t = useTexts()
  const { state, command, output } = install
  return (
    <section
      aria-label={t.install[state]}
      className="grid grid-cols-1 gap-2 rounded-md bg-card p-2"
    >
      <p role="status" className="font-medium">
        {t.install[state]}
      </p>
      <code
        dir="ltr"
        title={command.join(" ")}
        className={cn(
          "text-start font-mono text-xs text-muted-foreground",
          state === "done" ? "truncate" : "break-all",
        )}
      >
        {command.join(" ")}
      </code>
      {state === "asked" && (
        <div className="flex gap-1">
          <Button size="xs" onClick={() => answerInstall(id, true)}>
            {t.installYes}
          </Button>
          <Button size="xs" variant="ghost" onClick={() => answerInstall(id, false)}>
            {t.installNo}
          </Button>
        </div>
      )}
      {state === "failed" && (
        <pre
          dir="ltr"
          className="max-h-32 overflow-auto font-mono text-xs whitespace-pre-wrap text-destructive"
        >
          {output}
        </pre>
      )}
    </section>
  )
}
