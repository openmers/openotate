import fs from "node:fs"
import path from "node:path"
import type { ElementEdit } from "../../shared/style.ts"
import { writeAttribute, writeString } from "../edit/textForms.ts"
import {
  type Attribute,
  type ElementAt,
  elementAt,
  isNode,
  type Node,
  textOf,
} from "./elementAt.ts"
import { isComponent } from "./readElement.ts"

type Part = { start: number; end: number; text: string }

/**
 * Changes an attribute or the classes of the element in the code.
 *
 * @returns `false` when that needs more than another text, such as classes a variable holds.
 */
export function editElement(
  root: string,
  srcDir: string,
  { source, change }: Omit<ElementEdit, "id">,
  write: (file: string, before: string, after: string) => void,
): boolean {
  const drawn = elementAt(root, source)
  if (!drawn) return false
  const isOwn = "prop" in change && drawn.attributes.some(({ name }) => name === change.prop)
  const element = isOwn ? drawn : (drawn.wrapper ?? drawn)
  const part =
    "prop" in change
      ? editProp(element, change.prop, change.value)
      : editClasses(element, srcDir, change)
  if (!part) return false
  const { file, code } = element
  const after = code.slice(0, part.start) + part.text + code.slice(part.end)
  if (after !== code) write(file, code, after)
  return true
}

function editProp(element: ElementAt, name: string, value: string | null): Part | null {
  const old = element.attributes.find((attribute) => attribute.name === name)
  if (old && textOf(old) === null) return null
  if (value === null) return old ? takeOut(element, old) : nothing(element)
  return old ? replace(old, value) : insert(element, name, value)
}

const nothing = ({ nameEnd }: ElementAt): Part => ({ start: nameEnd, end: nameEnd, text: "" })

const insert = ({ nameEnd }: ElementAt, name: string, value: string): Part => ({
  start: nameEnd,
  end: nameEnd,
  text: ` ${name}=${writeAttribute(value, '"')}`,
})

const replace = ({ node, name }: Attribute, value: string): Part => ({
  start: node.start,
  end: node.end,
  text: `${name}=${writeAttribute(value, '"')}`,
})

/** With the space before it. */
function takeOut({ code }: ElementAt, { node }: Attribute): Part {
  const start = code.slice(0, node.start).trimEnd().length
  return { start, end: node.end, text: "" }
}

function editClasses(
  element: ElementAt,
  srcDir: string,
  { remove, add }: { remove: string[]; add: string[] },
): Part | null {
  const names = ["class", "className", "class:list"]
  const old = element.attributes.find(({ name }) => names.includes(name))
  if (!old) {
    // What is on the page then comes from the component, which puts its `className` last.
    if (remove.length > 0 && !isComponent(element.name)) return null
    if (add.length === 0) return remove.length > 0 ? null : nothing(element)
    return insert(element, classNameOf(element, srcDir), add.join(" "))
  }
  const next = (text: string) =>
    [
      ...text.split(/\s+/).filter((name) => name && !remove.includes(name) && !add.includes(name)),
      ...add,
    ].join(" ")
  const text = textOf(old)
  if (text !== null) {
    if (!hasAll(text, remove) && !isComponent(element.name)) return null
    if (!next(text)) return takeOut(element, old)
    // `[&_svg]:size-4` can stay as it is, unlike other texts with such signs.
    const plain = !/["{}\\]|&\w+;/.test(next(text))
    return plain
      ? { ...replace(old, ""), text: `${old.name}="${next(text)}"` }
      : replace(old, next(text))
  }
  const texts = literalsIn(old.value)
  const holder = remove.length > 0 ? texts.find((one) => hasAll(String(one.value), remove)) : null
  const chosen = holder ?? (remove.length === 0 || isComponent(element.name) ? texts[0] : null)
  if (!chosen) return null
  const [quote = '"'] = element.code.slice(chosen.start)
  return {
    start: chosen.start,
    end: chosen.end,
    text: writeString(next(String(chosen.value)), quote),
  }
}

const hasAll = (text: string, names: string[]) => {
  const own = text.split(/\s+/)
  return names.every((name) => own.includes(name))
}

/** Texts that are always there: in a list or call such as `cn("p-4", open && "bg-card")`, only the first. */
function literalsIn(value: Node | null): Node[] {
  const inner = value && isNode(value.expression) ? value.expression : null
  if (!inner) return []
  const parts =
    inner.type === "CallExpression"
      ? inner.arguments
      : inner.type === "ArrayExpression"
        ? inner.elements
        : []
  return (parts as unknown[]).filter(
    (part): part is Node =>
      isNode(part) && part.type === "Literal" && typeof part.value === "string",
  )
}

function classNameOf({ file, name }: ElementAt, srcDir: string): "class" | "className" {
  if (!file.endsWith(".astro")) return "className"
  if (!isComponent(name)) return "class"
  const own = `${name.split(".").at(-1)}.astro`
  const files = fs.readdirSync(srcDir, { recursive: true, encoding: "utf8" })
  return files.some((one) => path.basename(one) === own) ? "class" : "className"
}
