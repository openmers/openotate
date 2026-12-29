import { useStore } from "@nanostores/react"
import { useId } from "react"
import { $claude, allowInstalls, turnClaude } from "../stores/claude.ts"
import { role, turnEditor } from "../stores/editor.ts"
import {
  $language,
  chooseLanguage,
  type Language,
  languages,
  useTexts,
} from "../stores/language.ts"

export function Settings() {
  const t = useTexts()
  const chosen = useStore($language)
  const { on, installs } = useStore($claude)
  return (
    <section
      id="settings"
      aria-label={t.settings}
      className="grid gap-3 overflow-y-auto border-b p-3"
    >
      <Switch label={t.editor} help={t.editorHelp} on={role === "editor"} turn={turnEditor} />
      <Switch label={t.claude} help={t.claudeHelp} on={on} turn={turnClaude} />
      <Switch label={t.installs} help={t.installsHelp} on={installs} turn={allowInstalls} />
      <fieldset>
        <legend className="mb-1.5 font-medium">{t.language}</legend>
        <div className="grid grid-cols-2 gap-1">
          {(Object.keys(languages) as Language[]).map((language) => {
            const { name, flag } = languages[language]
            return (
              <label
                key={language}
                lang={language}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 hover:bg-accent has-checked:bg-accent has-checked:font-medium has-focus-visible:ring-2 has-focus-visible:ring-ring"
              >
                <input
                  type="radio"
                  name="language"
                  value={language}
                  checked={language === chosen}
                  onChange={() => chooseLanguage(language)}
                  className="sr-only"
                />
                <img src={flag} alt="" className="size-4" />
                {name}
              </label>
            )
          })}
        </div>
      </fieldset>
    </section>
  )
}

type SwitchProps = { label: string; help: string; on: boolean; turn: (on: boolean) => void }

function Switch({ label, help, on, turn }: SwitchProps) {
  const helpId = useId()
  return (
    <div className="grid gap-1">
      <label className="flex items-center justify-between gap-2 font-medium">
        {label}
        <input
          type="checkbox"
          checked={on}
          onChange={(event) => turn(event.target.checked)}
          aria-describedby={helpId}
          className="size-4 accent-pick"
        />
      </label>
      <p id={helpId} className="text-xs text-muted-foreground">
        {help}
      </p>
    </div>
  )
}
