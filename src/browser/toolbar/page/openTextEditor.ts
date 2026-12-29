const style =
  "display: inline; white-space: pre-wrap; user-select: text; cursor: text; outline: 2px solid oklch(0.65 0.18 255); outline-offset: 2px"

export type TextEditor = { element: HTMLElement; read: () => string; close: () => void }

/**
 * Lets the owner type in a text of the page. The text itself waits outside the page meanwhile and
 * comes back on close: React goes on with the same node.
 */
export function openTextEditor(text: Text): TextEditor {
  const element = document.createElement("openotate-text")
  element.contentEditable = "plaintext-only"
  element.style.cssText = style
  const [before = "", after = ""] = [/^\s*/, /\s*$/].map((edge) => edge.exec(text.data)?.[0])
  element.textContent = shownText(text)
  const parts = [new Text(before), element, new Text(after)]
  text.replaceWith(...parts)
  element.focus({ preventScroll: true })
  getSelection()?.selectAllChildren(element)
  getSelection()?.collapseToEnd()
  return {
    element,
    read: () => (element.textContent ?? "").replace(/\s*[\r\n]+\s*/g, " ").trim(),
    close: () => {
      element.replaceWith(text)
      for (const part of parts) part.remove()
    },
  }
}

/** The text as the browser shows it: its lines and spaces joined. */
export const shownText = (text: Text): string => text.data.replace(/[ \t\r\n\f]+/g, " ").trim()

/** Changes the text and keeps the space around it. */
export function setShownText(text: Text, shown: string): void {
  text.data = text.data.replace(
    /^(\s*)[\s\S]*?(\s*)$/,
    (_, before, after) => before + shown + after,
  )
}
