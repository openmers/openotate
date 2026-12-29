import { follow } from "../page/follow.ts"
import { sourceOf } from "../page/source.ts"

type Props = { element: Element; label?: boolean }

/** A frame around an element of the page, with the place it comes from. */
export function Outline({ element, label = true }: Props) {
  return (
    <div
      ref={(frame) => {
        if (!frame) return
        return follow(
          () => element,
          (box) => {
            if (!box) return
            frame.style.translate = `${box.x}px ${box.y}px`
            frame.style.width = `${box.width}px`
            frame.style.height = `${box.height}px`
          },
        )
      }}
      className="pointer-events-none fixed top-0 left-0 rounded-sm bg-pick/15 outline-2 outline-pick"
    >
      {label && (
        <span className="absolute bottom-full left-0 mb-1 rounded-sm bg-pick px-1.5 py-0.5 font-mono text-xs whitespace-nowrap text-white">
          {sourceOf(element) ?? element.localName}
        </span>
      )}
    </div>
  )
}
