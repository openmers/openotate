import { useStore } from "@nanostores/react"
import { XIcon } from "lucide-react"
import { useEffect } from "react"
import type { ElementEdit } from "../../../../shared/style.ts"
import { sourceOf } from "../../page/source.ts"
import { $changes } from "../../stores/changes.ts"
import { viewFile } from "../../stores/files.ts"
import { selectInSite } from "../../stores/inspecting.ts"
import { useTexts } from "../../stores/language.ts"
import { $becameNote, $code, changeElement, readCode } from "../../stores/styling.ts"
import { Button } from "../ui/button.tsx"
import { Section, SelectRow, TextRow } from "./rows.tsx"
import { Styles } from "./Styles.tsx"

/** What can be changed on the chosen element, written in the code at once. */
export function Properties({ element }: { element: Element }) {
  const t = useTexts()
  const source = sourceOf(element)
  const slot = element.getAttribute("data-slot")
  const changes = useStore($changes)
  const found = useStore($code)
  const becameNote = useStore($becameNote)
  const code = found?.source === source ? found : null
  // biome-ignore lint/correctness/useExhaustiveDependencies: a change, also an undone one, can be about this element
  useEffect(() => {
    if (source) readCode(source, slot)
  }, [source, slot, changes])
  // biome-ignore lint/correctness/useExhaustiveDependencies: the message is about another element
  useEffect(() => $becameNote.set(false), [source])
  const change = (label: string, edit: ElementEdit["change"]) => {
    if (!source) return
    const next = "prop" in edit ? edit.value : edit.add.join(" ")
    changeElement(element, source, edit, t.setTo(label, next || null))
  }
  const count = source
    ? element.ownerDocument.querySelectorAll(`[data-ot-src="${CSS.escape(source)}"]`).length
    : 0
  return (
    <aside
      aria-label={t.properties}
      className="flex w-72 min-w-0 flex-col overflow-y-auto overscroll-contain"
    >
      <header className="flex h-10 shrink-0 items-center gap-2 px-3">
        <h2 className="me-auto truncate font-semibold">
          {code?.name ?? slot ?? element.localName}
        </h2>
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label={t.close}
          title={t.close}
          onClick={() => selectInSite(null)}
        >
          <XIcon />
        </Button>
      </header>
      {source ? (
        <button
          type="button"
          dir="ltr"
          title={t.showFile(source)}
          onClick={() => viewFile(source)}
          className="shrink-0 cursor-pointer truncate px-3 pb-2 text-start font-mono text-xs text-muted-foreground hover:underline"
        >
          {source}
        </button>
      ) : (
        <p className="px-3 pb-2 text-muted-foreground">{t.notInCode}</p>
      )}
      {count > 1 && <p className="px-3 pb-2 text-xs text-pending">{t.drawnTimes(count)}</p>}
      {becameNote && (
        <p role="status" className="px-3 pb-2 text-xs text-pending">
          {t.changeBecameNote}
        </p>
      )}
      {code && code.choices.length + code.props.length > 0 && (
        <Section title={t.component}>
          {code.choices.map(({ name, options, chosen }) => (
            <SelectRow
              key={name}
              label={name}
              value={chosen}
              options={options.map((option) => ({ value: option, label: option }))}
              choose={(value) => change(name, { prop: name, value })}
            />
          ))}
          {code.props.map(({ name, value }) => (
            <TextRow
              key={`${name}:${value}`}
              label={name}
              value={value}
              save={(next) => change(name, { prop: name, value: next })}
            />
          ))}
        </Section>
      )}
      {source && <Styles element={element} change={change} />}
    </aside>
  )
}
