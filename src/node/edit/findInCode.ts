import { parseFile, position } from "../stamp.ts"
import { collapse, readMarkup, writeAttribute, writeMarkup, writeString } from "./textForms.ts"

/** A part of a file that is the text looked for. */
export type Found = {
  start: number
  end: number
  /** `line:column` of the element it stands directly in, for text between tags. */
  element: string | null
  write: (text: string) => string
}

type Node = { type: string; start: number; end: number; [key: string]: unknown }

const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && "type" in value

/** Attributes that are never text on the page. */
export const notText = /^(class|className|id|key|href|src|type|slot|style|client:.*|data-.*)$/

/** Finds a text in the markup and the strings of an `.astro`, JavaScript or TypeScript file. */
export function findInCode(code: string, file: string, text: string): Found[] {
  const found: Found[] = []
  const nameOf = (node: Node) =>
    isNode(node.name) ? code.slice(node.name.start, node.name.end) : ""

  const visit = (value: unknown, parent: Node | null, key: string) => {
    if (Array.isArray(value)) {
      for (const child of value) visit(child, parent, key)
      return
    }
    if (!isNode(value)) return
    const node = value
    if (node.type === "ImportDeclaration" || node.type === "TSLiteralType") return
    if (node.type === "JSXAttribute" && notText.test(nameOf(node))) return
    if (node.type === "JSXElement") {
      if (/^(script|style)$/.test(nameOf(node.openingElement as Node))) return
    }
    // The name of a property; `{ [key]: … }` aside, it is not shown.
    if (key === "key" && parent?.type === "Property") return

    const raw = code.slice(node.start, node.end)
    const add = (shown: unknown, write: Found["write"], from = node.start, to = node.end) => {
      if (typeof shown !== "string" || collapse(shown) !== text) return
      const element =
        node.type === "JSXText" && parent?.type === "JSXElement"
          ? position(code, parent.start)
          : null
      found.push({ start: from, end: to, element, write })
    }
    if (node.type === "JSXText") {
      const from = node.start + raw.length - raw.trimStart().length
      add(readMarkup(raw), writeMarkup, from, from + raw.trim().length)
    } else if (node.type === "Literal" && /^["']/.test(raw)) {
      const [quote = '"'] = raw
      if (parent?.type === "JSXAttribute")
        add(file.endsWith(".astro") ? node.value : readMarkup(raw.slice(1, -1)), (next) =>
          writeAttribute(next, quote),
        )
      else add(node.value, (next) => writeString(next, quote))
    } else if (node.type === "TemplateLiteral") {
      const [only, more] = node.quasis as { value: { cooked: string } }[]
      if (only && !more) add(only.value.cooked, (next) => writeString(next, "`"))
    }
    for (const [name, child] of Object.entries(node)) visit(child, node, name)
  }

  visit(parseFile(code, file), null, "")
  return found
}
