import { useStore } from "@nanostores/react"
import { $drop } from "../../stores/drop.ts"
import { $editing } from "../../stores/editing.ts"
import { $trying } from "../../stores/editor.ts"
import { EditStatus } from "../EditStatus.tsx"
import { DropMark } from "./DropMark.tsx"

/** What the site itself shows in the editor, next to the pins. */
export function SiteStatus() {
  const drop = useStore($drop)
  const editing = useStore($editing)
  const trying = useStore($trying)
  return (
    <>
      {drop && <DropMark {...drop} />}
      {editing && !trying && (
        <div className="pointer-events-auto fixed inset-x-0 bottom-4 mx-auto w-88 rounded-lg border bg-background shadow-xl *:border-b-0">
          <EditStatus />
        </div>
      )}
    </>
  )
}
