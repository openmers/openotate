import type { DropPlace } from "../../page/dropPlace.ts"
import { follow } from "../../page/follow.ts"

const thick = 4

/** A line where the component goes, or a frame around the element it goes in. */
export function DropMark({ element, where, beside }: DropPlace) {
  const inside = where === "inside"
  return (
    <div
      ref={(mark) => {
        if (!mark) return
        return follow(
          () => element,
          (box) => {
            if (!box) return
            const rtl = beside && getComputedStyle(element).direction === "rtl"
            const atEnd = where === "after" ? !rtl : where === "before" && rtl
            const x = beside && atEnd ? box.right : box.x
            const y = !beside && atEnd ? box.bottom : box.y
            const shift = inside ? 0 : thick / 2
            mark.style.translate = `${beside ? x - shift : x}px ${beside ? y : y - shift}px`
            mark.style.width = `${beside && !inside ? thick : box.width}px`
            mark.style.height = `${beside || inside ? box.height : thick}px`
          },
        )
      }}
      className={
        inside
          ? "pointer-events-none fixed top-0 left-0 rounded-sm bg-pick/15 outline-2 outline-pick outline-dashed"
          : "pointer-events-none fixed top-0 left-0 rounded-full bg-pick"
      }
    />
  )
}
