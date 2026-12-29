/**
 * The piece of text of the element at a point of the window. A click beside the text, such as on
 * the edge of a button, counts when the element has only one.
 */
export function textAt(element: Element, x: number, y: number): Text | null {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  const texts: Text[] = []
  while (walker.nextNode()) {
    const text = walker.currentNode as Text
    if (text.data.trim() && !text.parentElement?.closest("script, style, textarea, select"))
      texts.push(text)
  }
  const range = document.createRange()
  const under = texts.find((text) => {
    range.selectNodeContents(text)
    return [...range.getClientRects()].some(
      (box) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom,
    )
  })
  const [first, second] = texts
  return under ?? (first && !second && first.parentElement === element ? first : null)
}
