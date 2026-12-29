import { useStore } from "@nanostores/react"
import { Composer } from "./components/Composer.tsx"
import { Editor } from "./components/editor/Editor.tsx"
import { SiteStatus } from "./components/editor/SiteStatus.tsx"
import { FileViewer } from "./components/FileViewer.tsx"
import { Outline } from "./components/Outline.tsx"
import { Panel } from "./components/Panel.tsx"
import { Pin } from "./components/Pin.tsx"
import { role } from "./stores/editor.ts"
import { $viewed } from "./stores/files.ts"
import { $pageNotes } from "./stores/notes.ts"
import { $hovered, $picked } from "./stores/picking.ts"

export function Toolbar() {
  const hovered = useStore($hovered)
  const picked = useStore($picked)
  const notes = useStore($pageNotes)
  const viewed = useStore($viewed)
  const [first] = picked
  if (role === "editor") {
    return (
      <>
        <Editor />
        {viewed && <FileViewer {...viewed} />}
      </>
    )
  }
  return (
    <>
      {hovered && <Outline element={hovered} />}
      {picked.map((element, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: elements have no id, and are only added at the end
        <Outline key={index} element={element} />
      ))}
      {notes.map((note, index) => (
        <Pin key={note.id} note={note} number={index + 1} />
      ))}
      {first && <Composer anchor={first} count={picked.length} />}
      {role === "site" ? <SiteStatus /> : <Panel />}
      {viewed && <FileViewer {...viewed} />}
    </>
  )
}
