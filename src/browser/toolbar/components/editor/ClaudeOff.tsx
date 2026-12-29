import { useStore } from "@nanostores/react"
import { $claude, turnClaude } from "../../stores/claude.ts"
import { useTexts } from "../../stores/language.ts"
import { Button } from "../ui/button.tsx"

/** Says that notes wait until an agent looks, while Claude does not start by itself. */
export function ClaudeOff() {
  const t = useTexts()
  if (useStore($claude).on) return null
  return (
    <div className="mx-3 mb-3 grid gap-2 rounded-md bg-card p-2 text-xs">
      <p>{t.claudeOff}</p>
      <Button
        size="xs"
        variant="secondary"
        title={t.claudeHelp}
        onClick={() => turnClaude(true)}
        className="justify-self-start"
      >
        {t.turnClaudeOn}
      </Button>
    </div>
  )
}
