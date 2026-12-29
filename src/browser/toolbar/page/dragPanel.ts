import { $place } from "../stores/place.ts"
import { listen } from "./listen.ts"

/** The panel itself moves, so the browser has nothing to draw at the pointer. */
const nothing = new Image()
nothing.src = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"

/** Moves the panel with the pointer until it is dropped; Escape puts it back. */
export function dragPanel(start: DragEvent, panel: HTMLElement): void {
  const { dataTransfer } = start
  if (!dataTransfer) return
  const before = $place.get()
  const box = panel.getBoundingClientRect()
  const [x, y] = [start.clientX - box.left, start.clientY - box.top]
  dataTransfer.setDragImage(nothing, 0, 0)
  dataTransfer.effectAllowed = "move"
  // Firefox drags nothing without data.
  dataTransfer.setData("application/x-openotate", "")

  // The page must not take the panel for something dropped on it.
  const dragging = new AbortController()
  const on = listen(dragging.signal)
  on(["dragenter", "dragover", "drop"], (event) => {
    event.preventDefault()
    event.stopPropagation()
    if (event.type !== "dragover") return
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move"
    const top = event.clientY - y
    const bottom = innerHeight - top - panel.offsetHeight
    $place.set({
      left: event.clientX - x,
      ...(top < bottom ? { side: "top", distance: top } : { side: "bottom", distance: bottom }),
    })
  })
  on(["dragend"], (event) => {
    if (event.dataTransfer?.dropEffect === "none") $place.set(before)
    dragging.abort()
  })
}
