import { parse } from "@astrojs/compiler-rs"
import MagicString, { type SourceMap } from "magic-string"
import { parseSync } from "vite"

/**
 * Tags that stay as they are: React rejects unknown props on a fragment, Astro stops processing a
 * script that has attributes, and the rest is never on the page to point at.
 */
const skipped =
  /^((.+\.)?Fragment|html|head|title|base|meta|link|script|style|noscript|template|slot)$/

type Node = { type: string; start: number; end: number }
type OpeningElement = Node & { name: Node; typeArguments: Node | null; attributes: unknown[] }

/**
 * Adds `data-ot-src="file:line:column"` to every element of an `.astro`, `.jsx` or `.tsx` file.
 *
 * The attribute comes first, so a component that spreads its props passes on the place it was used
 * instead of its own markup: `<Button>` in a page points at the page, not at `button.tsx`.
 *
 * @returns `null` when there is nothing to mark or the file does not parse; the real compiler
 * then reports the error with its own message.
 */
export function stamp(code: string, file: string): { code: string; map: SourceMap } | null {
  const tree = parseFile(code, file)
  if (!tree) return null

  const output = new MagicString(code)
  for (const { name, start, typeArguments } of openingElements(tree)) {
    if (skipped.test(code.slice(name.start, name.end))) continue
    const mark = JSON.stringify(`${file}:${position(code, start)}`)
    output.appendLeft((typeArguments ?? name).end, ` data-ot-src=${mark}`)
  }
  if (!output.hasChanged()) return null
  // A map names its source relative to the file itself.
  const source = file.split("/").at(-1) ?? file
  const map = output.generateMap({ hires: true, source, includeContent: true })
  return { code: output.toString(), map }
}

/** The syntax tree; `null` when the file does not parse. */
export function parseFile(code: string, file: string): unknown {
  if (file.endsWith(".astro")) {
    const { ast, diagnostics } = parse(code)
    return diagnostics.length > 0 ? null : ast
  }
  const { program, errors } = parseSync(file, code)
  return errors.length > 0 ? null : program
}

export function* openingElements(node: unknown): Generator<OpeningElement> {
  if (typeof node !== "object" || node === null) return
  if ("type" in node && node.type === "JSXOpeningElement") yield node as OpeningElement
  for (const child of Object.values(node)) yield* openingElements(child)
}

/** `line:column` of an offset, both from 1. */
export function position(code: string, offset: number): string {
  const lines = code.slice(0, offset).split("\n")
  return `${lines.length}:${(lines.at(-1)?.length ?? 0) + 1}`
}
