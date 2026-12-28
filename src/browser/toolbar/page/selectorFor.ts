/** A selector that matches only `element`: from the nearest id, or from `body`. */
export function selectorFor(element: Element): string {
  const parts: string[] = []
  for (
    let node: Element | null = element;
    node && node !== document.body;
    node = node.parentElement
  ) {
    if (node.id && document.querySelectorAll(`#${CSS.escape(node.id)}`).length === 1) {
      parts.unshift(`#${CSS.escape(node.id)}`)
      return parts.join(" > ")
    }
    parts.unshift(step(node))
  }
  return ["body", ...parts].join(" > ")
}

function step(node: Element): string {
  const tag = CSS.escape(node.localName)
  const same = [...(node.parentElement?.children ?? [])].filter(
    (sibling) => sibling.localName === node.localName,
  )
  return same.length > 1 ? `${tag}:nth-of-type(${same.indexOf(node) + 1})` : tag
}
