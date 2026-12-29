import { $hovered, $picked, cancelPick, pick, togglePick } from "../stores/picking.ts"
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
    const choosing = $picked.get().length === 0 || event.shiftKey
    $hovered.set(choosing ? pageElement(event.target) : null)
  })

  // The page must not see the press: menus and dialogs already react to it before the click.
  on(["pointerdown", "pointerup", "mousedown", "mouseup"], (event) => {
    if (isToolbar(event.target)) return
    event.stopPropagation()
    // Shift+click adds an element; without this it would also select the text in between.
    if (event.shiftKey) event.preventDefault()
  })

  on(["click"], (event) => {
    if (isToolbar(event.target)) return
    event.preventDefault()
    event.stopPropagation()
    const element = $hovered.get() ?? pageElement(event.target)
    if (!element) return
    if (event.shiftKey) togglePick(element)
    else if ($picked.get().length === 0) pick(element)
  })

  // A dialog of the page that keeps focus inside would take it away from the note being written.
  on(["focusin", "focusout"], (event) => {
    if (isToolbar(event.target) || isToolbar(event.relatedTarget)) event.stopPropagation()
  })

  on(["keydown"], (event) => {
    if (event.key === "Escape" && $picked.get().length > 0) {
      event.stopPropagation()
      // Else the browser also closes an open `<dialog>`.
      event.preventDefault()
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

  // The new page of a view transition does not have the picked elements.
  document.addEventListener("astro:after-swap", cancelPick, { signal: listening.signal })

  return () => {
    listening.abort()
    $hovered.set(null)
    cancelPick()
  }
}
