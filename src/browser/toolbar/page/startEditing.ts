import { changeText } from "../stores/editing.ts"
import { $hovered } from "../stores/picking.ts"
import { catchUp, setTyping } from "./holdReload.ts"
import { listen } from "./listen.ts"
import { openTextEditor, shownText, type TextEditor } from "./openTextEditor.ts"
import { isToolbar, pageElement } from "./pageElement.ts"
import { textAt } from "./textAt.ts"

/**
 * Makes a click on a text of the page open it for typing instead of its own behavior.
 *
 * @returns a function that gives the page back.
 */
export function startEditing(): () => void {
  const listening = new AbortController()
  const on = listen(listening.signal)
  let open: { text: Text; editor: TextEditor } | null = null

  /** The key that closed the editor and is still down. */
  let closedBy: string | null = null

  const close = (save: boolean) => {
    if (!open) return
    const { text, editor } = open
    // First: taking the editor off the page also takes the focus away, which would save.
    open = null
    const next = editor.read()
    editor.close()
    setTyping(false)
    if (save && next !== shownText(text)) changeText(text, next)
    else catchUp()
  }
  const inEditor = (target: EventTarget | null) =>
    open !== null && target instanceof Node && open.editor.element.contains(target)
  const textUnder = (event: MouseEvent) => {
    const element = pageElement(event.target)
    return element && textAt(element, event.clientX, event.clientY)
  }

  on(["pointermove"], (event) => {
    $hovered.set(open ? null : (textUnder(event)?.parentElement ?? null))
  })

  on(["pointerdown", "pointerup", "mousedown", "mouseup"], (event) => {
    if (!isToolbar(event.target)) event.stopPropagation()
  })

  on(["click"], (event) => {
    if (isToolbar(event.target)) return
    event.preventDefault()
    event.stopPropagation()
    if (inEditor(event.target)) return
    close(true)
    const text = textUnder(event)
    if (!text) return
    $hovered.set(null)
    open = { text, editor: openTextEditor(text) }
    setTyping(true)
  })

  on(["focusin", "focusout"], (event) => {
    if (isToolbar(event.target) || isToolbar(event.relatedTarget)) event.stopPropagation()
    // Another window takes the focus as well, but the element stays the active one.
    if (event.type === "focusout" && inEditor(event.target)) {
      if (document.activeElement !== open?.editor.element) close(true)
    }
  })

  // Shortcuts of the page, and the keys that press a button the text is in, must not work.
  on(["keydown", "keyup", "keypress"], (event) => {
    // The editor is gone by now, and Astro closes the app when Escape comes up.
    if (event.type === "keyup" && event.key === closedBy) {
      closedBy = null
      event.stopPropagation()
      return
    }
    if (!inEditor(event.target)) return
    event.stopPropagation()
    if (event.isComposing) return
    if (event.key === " ") {
      event.preventDefault()
      if (event.type === "keydown") document.execCommand("insertText", false, " ")
    }
    if (event.key !== "Enter" && event.key !== "Escape") return
    event.preventDefault()
    if (event.type !== "keydown") return
    closedBy = event.key
    close(event.key === "Enter")
  })

  document.addEventListener("astro:before-swap", () => close(false), { signal: listening.signal })

  return () => {
    close(true)
    listening.abort()
    $hovered.set(null)
  }
}
