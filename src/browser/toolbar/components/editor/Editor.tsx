import { useStore } from "@nanostores/react"
import { useState } from "react"
import { $device } from "../../stores/editor.ts"
import { $inspected } from "../../stores/inspecting.ts"
import { useTexts } from "../../stores/language.ts"
import { Properties } from "./Properties.tsx"
import { Side } from "./Side.tsx"
import { SiteFrame } from "./SiteFrame.tsx"
import { type Sizes, sizeOf } from "./size.ts"
import { TopBar } from "./TopBar.tsx"

/** The whole window: the site in a frame, with what can be done to it around it. */
export function Editor() {
  const t = useTexts()
  const inspected = useStore($inspected)
  const device = useStore($device)
  const [room, setRoom] = useState<Sizes | null>(null)
  const size = room && sizeOf(device, room)
  return (
    <main
      aria-label={t.editor}
      className="pointer-events-auto fixed inset-0 grid grid-cols-[auto_1fr_auto] grid-rows-[auto_1fr] bg-background"
    >
      <TopBar scale={size?.scale ?? 1} />
      <Side />
      <SiteFrame size={size} onRoom={setRoom} />
      {inspected && <Properties element={inspected} />}
    </main>
  )
}
