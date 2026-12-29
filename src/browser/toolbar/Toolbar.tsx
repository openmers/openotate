import { useStore } from "@nanostores/react"
import { Composer } from "./components/Composer.tsx"
import { DropMark } from "./components/editor/DropMark.tsx"
import { Editor } from "./components/editor/Editor.tsx"
import { SiteStatus } from "./components/editor/SiteStatus.tsx"
import { FileViewer } from "./components/FileViewer.tsx"
import { MoveBar } from "./components/MoveBar.tsx"
import { Outline } from "./components/Outline.tsx"
import { Panel } from "./components/Panel.tsx"
import { Pin } from "./components/Pin.tsx"
import { $drop } from "./stores/drop.ts"
import { $trying, role } from "./stores/editor.ts"
import { $viewed } from "./stores/files.ts"
import { $inspected } from "./stores/inspecting.ts"
import { $moving } from "./stores/moving.ts"
import { $pageNotes } from "./stores/notes.ts"
import { $hovered, $picked } from "./stores/picking.ts"

export function Toolbar() {
  const hovered = useStore($hovered)
  const picked = useStore($picked)
  const notes = useStore($pageNotes)
  const viewed = useStore($viewed)
  const inspected = useStore($inspected)
  const trying = useStore($trying)
  const drop = useStore($drop)
  const moving = useStore($moving)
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
      {inspected && !trying && !picked.includes(inspected) && <Outline element={inspected} />}
      {hovered && <Outline element={hovered} />}
      {picked.map((element, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: elements have no id, and are only added at the end
        <Outline key={index} element={element} label={picked.length > 1} />
      ))}
      {notes.map((note, index) => (
        <Pin key={note.id} note={note} number={index + 1} />
      ))}
      {first && picked.length === 1 && <MoveBar element={first} />}
      {drop && <DropMark {...drop} />}
      {first && !moving && <Composer anchor={first} count={picked.length} />}
      {role === "site" ? <SiteStatus /> : <Panel />}
      {viewed && <FileViewer {...viewed} />}
    </>
  )
}
