import { type Element, isMarkup, type Node, tagOf } from "./components.ts"

type Where = "before" | "after" | "inside"

/** What the variables an element can use depend on: the function or `{…}` it is in, or the file. */
const scopeOf = ({ around }: Element): Node | undefined => around.find((node) => !isMarkup(node))

const has = (outer: Node, inner: Node) => outer.start <= inner.start && inner.end <= outer.end

/** Whether it stands between other markup, not in an expression that needs it. */
export const isPlace = ({ around: [parent] }: Element): boolean =>
  parent !== undefined && (isMarkup(parent) || parent.type === "AstroRoot")

/** Whether moving the code alone keeps it right. */
export function canMove(moved: Element, target: Element, where: Where): boolean {
  if (moved.file !== target.file || has(moved.node, target.node)) return false
  if (scopeOf(moved) !== scopeOf(target)) return false
  if (!isPlace(moved)) return false
  const parent = where === "inside" ? target.node : target.around[0]
  const attributes = (moved.node.openingElement as { attributes: Node[] }).attributes
  const hasSlot = attributes.some(({ start }) => /^slot\s*=/.test(moved.code.slice(start)))
  if (hasSlot && parent !== moved.around[0]) return false
  if (where !== "inside") return isPlace(target)
  // A component may not show what is put in it, unless it already has something there.
  const children = target.node.children as Node[]
  return (
    Boolean(target.node.closingElement) &&
    (/^[a-z]/.test(tagOf(target)) || children.some(({ type }) => type === "JSXElement"))
  )
}

/** Takes an element out of the code and puts it back next to another one or as its last child. */
export function moveCode(moved: Element, target: Element, where: Where): string {
  const { code, node } = moved
  const eol = code.includes("\r\n") ? "\r\n" : "\n"
  const from = linesOf(code, node.start, node.end)
  const text = code.slice(node.start, node.end)
  const indented = (indent: string) =>
    // The spaces at the start of a line count in these.
    from.indent === null || /`|<(pre|textarea)\b/.test(text)
      ? text
      : text.replaceAll(`\n${from.indent}`, `\n${indent}`)
  const inLine = /\s/.test((code[node.start - 1] ?? "") + (code[node.end] ?? "")) ? " " : ""

  let at: number
  let put: string
  if (where === "inside") {
    const { start, end } = target.node.closingElement as Node
    const closing = linesOf(code, start, end)
    at = closing.indent === null ? start : closing.start
    const child = (target.node.children as Node[]).find(({ type }) => type === "JSXElement")
    const indent =
      (child && linesOf(code, child.start, child.end).indent) ??
      closing.indent + (/^\t/m.test(code) ? "\t" : "  ")
    put = closing.indent === null ? text : indent + indented(indent) + eol
  } else {
    const { start, end } = target.node
    const { indent, blank } = linesOf(code, start, end)
    const gap = indent === null ? inLine : eol + (blank ? eol : "") + indent
    const again = indent === null ? text : indented(indent)
    at = where === "before" ? start : end
    put = where === "before" ? again + gap : gap + again
  }
  return at <= from.start
    ? code.slice(0, at) + put + code.slice(at, from.start) + code.slice(from.end)
    : code.slice(0, from.start) + code.slice(from.end, at) + put + code.slice(at)
}

export function removeCode({ code, node }: Element): string {
  const { start, end } = linesOf(code, node.start, node.end)
  return code.slice(0, start) + code.slice(end)
}

/** Puts a copy of an element right after it. */
export function copyCode({ code, node: { start, end } }: Element): string {
  const { indent, blank } = linesOf(code, start, end)
  const eol = code.includes("\r\n") ? "\r\n" : "\n"
  const gap = indent === null ? "" : eol + (blank ? eol : "") + indent
  return code.slice(0, end) + gap + code.slice(start, end) + code.slice(end)
}

/**
 * The whole lines something is on, with an empty line next to them; only the thing itself, and no
 * indent, when it shares them with something else.
 */
function linesOf(code: string, start: number, end: number) {
  const first = code.lastIndexOf("\n", start - 1) + 1
  const next = code.indexOf("\n", end)
  const last = next < 0 ? code.length : next + 1
  const indent = code.slice(first, start)
  if (indent.trim() || code.slice(end, last).trim())
    return { start, end, indent: null, blank: false }
  const after = /^[ \t]*\r?\n/.exec(code.slice(last))?.[0].length ?? 0
  const before = /(?<=\n)[ \t]*\r?\n$/.exec(code.slice(0, first))?.[0].length ?? 0
  return {
    start: after ? first : first - before,
    end: last + after,
    indent,
    blank: after + before > 0,
  }
}
