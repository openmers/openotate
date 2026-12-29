import { useStore } from "@nanostores/react"
import { cn } from "cn"
import { ChevronRightIcon } from "lucide-react"
import { useEffect, useRef } from "react"
import { layerName, layersIn } from "../../page/layers.ts"
import { $frame } from "../../stores/editor.ts"
import { $inspected, $siteChanges, pointInSite, selectInSite } from "../../stores/inspecting.ts"
import { useTexts } from "../../stores/language.ts"
import { sharedAtom } from "../../stores/shared.ts"

/** Layers the owner opened or closed, by place in the tree; the others are open near the top. */
const $toggled = sharedAtom<Record<string, boolean>>("layers", {})

/** The elements of the page as a tree. */
export function Layers() {
  useStore($siteChanges)
  const body = useStore($frame)?.contentDocument?.body
  return (
    <div dir="ltr" className="overflow-auto overscroll-contain px-2 pb-3">
      {body && <LayerList of={body} path="" depth={0} />}
    </div>
  )
}

function LayerList({ of, path, depth }: { of: Element; path: string; depth: number }) {
  return (
    <ul>
      {layersIn(of).map((element, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: an element has nothing else that stays the same when the site loads again
        <Layer key={`${path}/${index}`} element={element} path={`${path}/${index}`} depth={depth} />
      ))}
    </ul>
  )
}

function Layer({ element, path, depth }: { element: Element; path: string; depth: number }) {
  const t = useTexts()
  const inspected = useStore($inspected)
  const toggled = useStore($toggled)[path]
  const row = useRef<HTMLDivElement>(null)
  const current = inspected === element
  const holds = !current && inspected !== null && element.contains(inspected)
  const open = toggled ?? (depth < 2 || holds)
  const hasLayers = layersIn(element).length > 0
  const { component, text } = layerName(element)
  useEffect(() => {
    if (current) row.current?.scrollIntoView({ block: "nearest" })
  }, [current])
  return (
    <li>
      <div
        ref={row}
        style={{ paddingLeft: depth * 12 }}
        className={cn("flex h-7 items-center rounded-md hover:bg-accent", current && "bg-accent")}
      >
        {hasLayers ? (
          <button
            type="button"
            aria-label={t.showLayers}
            aria-expanded={open}
            onClick={() => $toggled.set({ ...$toggled.get(), [path]: !open })}
            className="grid size-6 shrink-0 cursor-pointer place-items-center rounded outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronRightIcon className={cn("size-3.5", open && "rotate-90")} />
          </button>
        ) : (
          <span className="size-6 shrink-0" />
        )}
        <button
          type="button"
          aria-current={current}
          onClick={() => selectInSite(element)}
          onPointerEnter={() => pointInSite(element)}
          onPointerLeave={() => pointInSite(null)}
          className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-1.5 rounded pe-2 text-start outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <code
            className={cn(
              "shrink-0 rounded bg-card px-1 font-mono text-xs",
              component ? "text-feedback" : "text-acknowledged",
            )}
          >
            {component ?? element.localName}
          </code>
          <span className="truncate text-xs text-muted-foreground">{text}</span>
        </button>
      </div>
      {open && hasLayers && <LayerList of={element} path={path} depth={depth + 1} />}
    </li>
  )
}
