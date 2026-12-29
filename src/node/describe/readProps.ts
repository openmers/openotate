import fs from "node:fs"
import path from "node:path"
import { openingElements, parseFile, position } from "../stamp.ts"

type Attribute = {
  name?: { name: unknown }
  value?: { start: number; end: number; value?: unknown; expression?: { value?: unknown } } | null
}

/**
 * The props written on the element at `source`: a string as its value, other code as it stands
 * there, such as `{plan.variant}`.
 */
export function readProps(root: string, source: string): Record<string, string> {
  const [, file = "", place] = /^(.+?):(\d+:\d+)$/.exec(source) ?? []
  const full = path.join(root, file)
  if (!place || !fs.existsSync(full)) return {}
  const code = fs.readFileSync(full, "utf8")
  const props: Record<string, string> = {}
  for (const element of openingElements(parseFile(code, file))) {
    if (position(code, element.start) !== place) continue
    for (const { name, value } of element.attributes as Attribute[]) {
      if (typeof name?.name !== "string" || !value) continue
      const text = value.value ?? value.expression?.value
      props[name.name] = typeof text === "string" ? text : code.slice(value.start, value.end)
    }
  }
  return props
}
