import { useStore } from "@nanostores/react"
import { useState } from "react"
import { $device } from "../../stores/editor.ts"
import { useTexts } from "../../stores/language.ts"
import { $editor } from "../../stores/setup.ts"
import { Side } from "./Side.tsx"
import { SiteFrame } from "./SiteFrame.tsx"
import { type Sizes, sizeOf } from "./size.ts"
import { TopBar } from "./TopBar.tsx"

/** The whole window: the site in a frame, with what can be done to it around it. */
export function Editor() {
  const t = useTexts()
  const device = useStore($device)
  const [room, setRoom] = useState<Sizes | null>(null)
  const editor = useStore($editor)
  const size = room && sizeOf(device, room)
  return (
    <main
      aria-label={t.editor}
      className="pointer-events-auto fixed inset-0 flex flex-col bg-background"
    >
      {editor?.topBar && <TopBar editor={editor} parts={editor.topBar} scale={size?.scale ?? 1} />}
      <div className="flex min-h-0 flex-1">
        {editor && <Side parts={editor.side} />}
        <SiteFrame size={size} onRoom={setRoom} />
      </div>
    </main>
  )
}
