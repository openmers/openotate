import { useCallback, useState } from "react"
import { $frame, frameName } from "../../stores/editor.ts"
import { useTexts } from "../../stores/language.ts"
import type { Sizes, sizeOf } from "./size.ts"

type Props = { size: ReturnType<typeof sizeOf> | null; onRoom: (room: Sizes) => void }

/** The site as it is, in a window of its own: with its breakpoints and what it fixes to the edges. */
export function SiteFrame({ size, onRoom }: Props) {
  const t = useTexts()
  // The address changes while the owner looks around, and the frame must not load again for that.
  const [address] = useState(() => location.href)
  // A new function on every render would observe again, which reports the size and renders again.
  const watchRoom = useCallback(
    (room: HTMLDivElement) => {
      const observer = new ResizeObserver(() =>
        onRoom({ width: room.clientWidth, height: room.clientHeight }),
      )
      observer.observe(room)
      return () => observer.disconnect()
    },
    [onRoom],
  )
  return (
    <div className="min-h-0 min-w-0 rounded-ss-lg bg-canvas p-3">
      <div ref={watchRoom} dir="ltr" className="flex size-full justify-center overflow-hidden">
        <div style={{ width: size ? size.width * size.scale : 0 }} className="h-full shrink-0">
          <iframe
            ref={(frame) => $frame.set(frame)}
            name={frameName}
            title={t.site}
            src={address}
            style={size ? { ...size, scale: String(size.scale) } : undefined}
            className="origin-top-left rounded-md bg-white shadow-xl"
          />
        </div>
      </div>
    </div>
  )
}
