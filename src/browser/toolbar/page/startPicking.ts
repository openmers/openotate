import { $hovered, $picked, cancelPick, pick } from "../stores/picking.ts"
import { isToolbar, pageElement } from "./pageElement.ts"

/**
 * Makes the page answer to the pointer with a choice of element instead of its own behavior.
 *
 * @returns a function that gives the page back.
 */
export function startPicking(): () => void {
  const listening = new AbortController()
  const on = <K extends keyof WindowEventMap>(
    types: K[],
    handle: (event: WindowEventMap[K]) => void,
  ) => {
    for (const type of types) {
      window.addEventListener(type, handle, { capture: true, signal: listening.signal })
    }
  }

  on(["pointermove"], (event) => {
    if ($picked.get().length === 0) $hovered.set(pageElement(event.target))
  })

  // The page must not see the press: menus and dialogs already react to it before the click.
  on(["pointerdown", "pointerup", "mousedown", "mouseup"], (event) => {
    if (!isToolbar(event.target)) event.stopPropagation()
  })

  on(["click"], (event) => {
    if (isToolbar(event.target)) return
    event.preventDefault()
    event.stopPropagation()
    const element = $hovered.get() ?? pageElement(event.target)
    if (element && $picked.get().length === 0) pick(element)
  })

  // A dialog of the page that keeps focus inside would take it away from the note being written.
  on(["focusin", "focusout"], (event) => {
    if (isToolbar(event.target) || isToolbar(event.relatedTarget)) event.stopPropagation()
  })

  on(["keydown"], (event) => {
    if (event.key === "Escape" && $picked.get().length > 0) {
      event.stopPropagation()
      cancelPick()
      return
    }
    const hovered = $hovered.get()
    if (!hovered || isToolbar(event.target)) return
    const next =
      event.key === "ArrowUp"
        ? hovered.parentElement
        : event.key === "ArrowDown"
          ? hovered.firstElementChild
          : null
    if (!next || !pageElement(next)) return
    event.preventDefault()
    event.stopPropagation()
    $hovered.set(next)
  })

  return () => {
    listening.abort()
    $hovered.set(null)
    cancelPick()
  }
}
