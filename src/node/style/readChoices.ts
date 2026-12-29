import fs from "node:fs"
import { findFile } from "../describe/siteFiles.ts"
import { parseFile } from "../stamp.ts"
import { isNode, type Node } from "./elementAt.ts"

type Choices = { options: Record<string, string[]>; defaults: Record<string, string> }

/** What the component of a `data-slot` lets you choose: the variants of its `cva`. */
export function readChoices(srcDir: string, slot: string): Choices {
  const none: Choices = { options: {}, defaults: {} }
  const name = `${slot.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase())}Variants`
  const starts = new RegExp(`\\b${name}\\s*=\\s*cva\\(`)
  if (!/^\w+$/.test(name)) return none
  const file = findFile(srcDir, [".tsx", ".jsx", ".ts", ".astro"], (text) => starts.test(text))
  if (!file) return none
  const call = findVariable(parseFile(fs.readFileSync(file, "utf8"), file), name)
  const settings = fields((call?.arguments as unknown[] | undefined)?.[1])
  const options = Object.entries(fields(settings.variants)).map(
    ([choice, values]) => [choice, Object.keys(fields(values))] as const,
  )
  const defaults = Object.entries(fields(settings.defaultVariants)).map(
    ([choice, value]) => [choice, String(isNode(value) ? value.value : value)] as const,
  )
  return { options: Object.fromEntries(options), defaults: Object.fromEntries(defaults) }
}

function findVariable(value: unknown, name: string): Node | null {
  if (typeof value !== "object" || value === null) return null
  if (isNode(value) && value.type === "VariableDeclarator") {
    if (isNode(value.id) && value.id.name === name) return isNode(value.init) ? value.init : null
  }
  for (const child of Object.values(value)) {
    const found = findVariable(child, name)
    if (found) return found
  }
  return null
}

function fields(value: unknown): Record<string, unknown> {
  if (!isNode(value) || value.type !== "ObjectExpression") return {}
  return Object.fromEntries(
    (value.properties as Node[]).flatMap((property) => {
      const { key } = property
      return isNode(key) ? [[String(key.name ?? key.value), property.value]] : []
    }),
  )
}
