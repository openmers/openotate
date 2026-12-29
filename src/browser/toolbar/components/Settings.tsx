import { useStore } from "@nanostores/react"
import { $claude, turnClaude } from "../stores/claude.ts"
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
  const { on } = useStore($claude)
  return (
    <section
      id="settings"
      aria-label={t.settings}
      className="grid gap-3 overflow-y-auto border-b p-3"
    >
      <label className="flex items-center justify-between gap-2 font-medium">
        {t.claude}
        <input
          type="checkbox"
          checked={on}
          onChange={(event) => turnClaude(event.target.checked)}
          aria-describedby="claude-help"
          className="size-4 accent-pick"
        />
      </label>
      <p id="claude-help" className="-mt-2 text-xs text-muted-foreground">
        {t.claudeHelp}
      </p>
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
