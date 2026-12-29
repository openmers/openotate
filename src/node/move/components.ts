import path from "node:path"
import { parseFile } from "../stamp.ts"

export type Node = { type: string; start: number; end: number; [key: string]: unknown }
/** An element with what is around it, the nearest first. */
export type Element = { file: string; code: string; node: Node; around: Node[] }
type Import = { from: string; name: string; local: string }
export type Markup = { elements: Element[]; imports: Import[] }

const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && "type" in value

export const isMarkup = ({ type }: Node): boolean => type === "JSXElement" || type === "JSXFragment"

export const tagOf = ({ code, node }: Element): string => {
  const { name } = node.openingElement as { name: Node }
  return code.slice(name.start, name.end)
}

/** Every element of a file and what the file imports. */
export function readMarkup(file: string, code: string): Markup {
  const elements: Element[] = []
  const imports: Import[] = []
  const visit = (value: unknown, around: Node[]) => {
    if (Array.isArray(value)) {
      for (const child of value) visit(child, around)
      return
    }
    if (typeof value !== "object" || value === null) return
    if (!isNode(value)) {
      visit(Object.values(value), around)
      return
    }
    if (value.type === "ImportDeclaration") {
      const { value: from } = value.source as { value: string }
      for (const { type, local, imported } of value.specifiers as Record<string, Node>[]) {
        const name = String(type) === "ImportDefaultSpecifier" ? "default" : imported?.name
        if (local) imports.push({ from, name: String(name), local: String(local.name) })
      }
      return
    }
    if (value.type === "JSXElement") elements.push({ file, code, node: value, around })
    visit(Object.values(value), [value, ...around])
  }
  visit(parseFile(code, file), [])
  return { elements, imports }
}

/**
 * The names a component can be imported by when the element is all it draws, so that the element can
 * be moved by moving the component. None when there is more, or it is not sure.
 */
export function drawnBy(element: Element, { elements }: Markup): string[] {
  const { file, code, node, around } = element
  if (file.endsWith(".astro")) {
    const drawn = elements.filter(
      (one) => one.around[0]?.type === "AstroRoot" && !/^(style|script)$/.test(tagOf(one)),
    )
    return drawn.length === 1 && drawn[0]?.node === node ? ["default"] : []
  }
  const from = around.findIndex(({ type }) => type !== "ParenthesizedExpression")
  const isDrawn = /^(ReturnStatement|ArrowFunctionExpression)$/.test(around[from]?.type ?? "")
  const at = around.findIndex(({ type }) => /Function/.test(type))
  if (!isDrawn || at < 0) return []
  const holder = around[at]?.id ? around[at] : around[at + 1]
  const name = (holder?.id as { name?: string } | null | undefined)?.name
  if (!name) return []
  const isDefault = new RegExp(`export\\s+default\\s+(function\\s+)?${name}\\b`).test(code)
  return isDefault ? [name, "default"] : [name]
}

/** The names a file uses for a component of another file. */
export function localNames({ imports }: Markup, user: string, file: string, names: string[]) {
  const bare = (name: string) => name.replace(/\.\w+$/, "").replace(/\/index$/, "")
  const wanted = bare(file)
  return imports
    .filter(({ from, name }) => {
      if (!names.includes(name)) return false
      if (from.startsWith(".")) {
        return bare(path.posix.join(path.posix.dirname(user), from)) === wanted
      }
      // An alias such as `@/`; the rest of it is the end of the path.
      return `/${wanted}`.endsWith(`/${bare(from.replace(/^[^/]*\//, ""))}`)
    })
    .map(({ local }) => local)
}
