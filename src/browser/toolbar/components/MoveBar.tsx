import { cn } from "cn"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CopyIcon,
  CornerLeftUpIcon,
  GripVerticalIcon,
  Trash2Icon,
} from "lucide-react"
import { dragAlone, dragElement } from "../page/acceptDrops.ts"
import { isBeside } from "../page/dropPlace.ts"
import { follow } from "../page/follow.ts"
import { around } from "../page/layers.ts"
import { pageElement } from "../page/pageElement.ts"
import { sourceOf } from "../page/source.ts"
import { role } from "../stores/editor.ts"
import { inspect } from "../stores/inspecting.ts"
import { useTexts } from "../stores/language.ts"
import { copyElement, move, removeElement } from "../stores/moving.ts"
import { pick } from "../stores/picking.ts"
import { Button } from "./ui/button.tsx"

/** Over the chosen element: a handle to drag it by, and buttons that move it by one, choose what it is in, copy it or remove it. */
export function MoveBar({ element }: { element: Element }) {
  const t = useTexts()
  const { parent, siblings = [] } = around(element) ?? {}
  const outer = pageElement(parent ?? null)
  const index = siblings.indexOf(element)
  const [before, after] = [siblings[index - 1], siblings[index + 1]]
  const turned = isBeside(element) && "-rotate-90 rtl:rotate-90"
  return (
    <div
      dir="ltr"
      ref={(bar) => {
        if (!bar) return
        return follow(
          () => element,
          (box) => {
            if (!box) return
            const left = Math.max(4, Math.min(box.x, innerWidth - bar.offsetWidth - 4))
            const top = Math.max(4, box.y - bar.offsetHeight - 4)
            bar.style.translate = `${left}px ${top}px`
          },
        )
      }}
      className="pointer-events-auto fixed top-0 left-0 flex items-center gap-1"
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the buttons next to it do the same with the keyboard */}
      <span
        draggable
        title={t.dragToMove}
        onDragStart={({ nativeEvent }) => {
          dragElement(nativeEvent, element)
          dragAlone(nativeEvent)
        }}
        className="flex h-6 cursor-grab items-center gap-1 rounded-sm bg-pick pe-1.5 font-mono text-xs whitespace-nowrap text-white active:cursor-grabbing"
      >
        <GripVerticalIcon className="size-3.5" />
        {sourceOf(element) ?? element.localName}
      </span>
      <div
        dir={getComputedStyle(element).direction}
        className="flex rounded-md border bg-background shadow-md"
      >
        <Button
          size="icon-xs"
          variant="ghost"
          disabled={!outer}
          aria-label={t.chooseOuter}
          title={t.chooseOuter}
          onClick={() => {
            if (!outer) return
            pick(outer)
            if (role === "site") inspect(outer)
          }}
        >
          <CornerLeftUpIcon />
        </Button>
        <Button
          size="icon-xs"
          variant="ghost"
          disabled={!before}
          aria-label={t.moveBack}
          title={t.moveBack}
          onClick={() => before && move(element, "before", before)}
        >
          <ArrowUpIcon className={cn(turned)} />
        </Button>
        <Button
          size="icon-xs"
          variant="ghost"
          disabled={!after}
          aria-label={t.moveOn}
          title={t.moveOn}
          onClick={() => after && move(element, "after", after)}
        >
          <ArrowDownIcon className={cn(turned)} />
        </Button>
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label={t.copyElement}
          title={t.copyElement}
          onClick={() => copyElement(element)}
        >
          <CopyIcon />
        </Button>
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label={t.removeElement}
          title={t.removeElement}
          onClick={() => removeElement(element)}
        >
          <Trash2Icon />
        </Button>
      </div>
    </div>
  )
}
