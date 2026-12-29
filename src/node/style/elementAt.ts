import fs from "node:fs"
import path from "node:path"
import { openingElements, parseFile, position } from "../stamp.ts"

export type Node = { type: string; start: number; end: number; [key: string]: unknown }
export type Attribute = { name: string; node: Node; value: Node | null }
export type ElementAt = {
  file: string
  code: string
  name: string
  /** Where a new attribute can go. */
  nameEnd: number
  attributes: Attribute[]
  /**
   * The component this element is drawn for, as in `<Button render={<a href="/" />}>`: the choices
   * and the classes are there.
   */
  wrapper: ElementAt | null
}

export const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && "type" in value

/** The element written at `file:line:column`; `null` when the code there is another by now. */
export function elementAt(root: string, source: string): ElementAt | null {
  const [, file = "", place] = /^(.+?):(\d+:\d+)$/.exec(source) ?? []
  const full = path.resolve(root, file)
  if (!place || !full.startsWith(path.resolve(root) + path.sep) || !fs.existsSync(full)) return null
  const code = fs.readFileSync(full, "utf8")
  const all = [...openingElements(parseFile(code, file))].map((element) => ({
    file,
    code,
    start: element.start,
    name: code.slice(element.name.start, element.name.end),
    nameEnd: (element.typeArguments ?? element.name).end,
    attributes: attributesOf(element.attributes as Node[], code),
  }))
  const element = all.find(({ start }) => position(code, start) === place)
  if (!element) return null
  const wrapper = all.find(({ attributes }) =>
    attributes.some(
      ({ name, value }) =>
        name === "render" && isNode(value?.expression) && startsAt(value.expression, element.start),
    ),
  )
  return { ...element, wrapper: wrapper ? { ...wrapper, wrapper: null } : null }
}

const startsAt = (expression: Node, start: number) =>
  expression.type === "JSXElement" && expression.start === start

const attributesOf = (nodes: Node[], code: string): Attribute[] =>
  nodes.flatMap((node) =>
    node.type === "JSXAttribute" && isNode(node.name)
      ? [
          {
            name: code.slice(node.name.start, node.name.end),
            node,
            value: isNode(node.value) ? node.value : null,
          },
        ]
      : [],
  )

/** The text an attribute has, also written as `{"text"}`; `null` when it is other code. */
export function textOf({ value }: Attribute): string | null {
  if (!value) return null
  const inner = isNode(value.expression) ? value.expression : value
  return inner.type === "Literal" && typeof inner.value === "string" ? inner.value : null
}
