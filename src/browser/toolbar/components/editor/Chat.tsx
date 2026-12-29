import { sayInSite } from "../../stores/editor.ts"
import { useTexts } from "../../stores/language.ts"
import { NoteList } from "../NoteList.tsx"
import { TextForm } from "../TextForm.tsx"
import { ClaudeOff } from "./ClaudeOff.tsx"

/** The notes, and a place to write one about the whole page. */
export function Chat() {
  const t = useTexts()
  return (
    <>
      <ClaudeOff />
      <div className="flex min-h-0 flex-1 flex-col">
        <NoteList quiet={false} />
      </div>
      <div className="border-t p-3">
        <TextForm
          draft="page"
          label={t.sayAboutPage}
          submit={t.send}
          onSubmit={(text) => sayInSite(text)}
        />
      </div>
    </>
  )
}
