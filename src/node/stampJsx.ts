import MagicString, { type SourceMap } from "magic-string"
import { parseSync, Visitor } from "vite"

/**
 * Adds `data-ot-src="file:line:column"` to every JSX element of a file.
 *
 * The attribute comes first, so a component that spreads its props passes on the place it was used
 * instead of its own markup: `<Button>` in a page points at the page, not at `button.tsx`.
 *
 * @returns `null` when there is nothing to mark or the file does not parse; the real compiler
 * then reports the error with its own message.
 */
export function stampJsx(code: string, file: string): { code: string; map: SourceMap } | null {
  const { program, errors } = parseSync(file, code)
  if (errors.length > 0) return null

  const output = new MagicString(code)
  new Visitor({
    JSXOpeningElement({ name, start, typeArguments }) {
      // React rejects unknown props on a fragment.
      if (/(^|\.)Fragment$/.test(code.slice(name.start, name.end))) return
      const mark = JSON.stringify(`${file}:${position(code, start)}`)
      output.appendLeft((typeArguments ?? name).end, ` data-ot-src=${mark}`)
    },
  }).visit(program)

  if (!output.hasChanged()) return null
  return { code: output.toString(), map: output.generateMap({ hires: true, source: file }) }
}

function position(code: string, offset: number): string {
  const lines = code.slice(0, offset).split("\n")
  return `${lines.length}:${(lines.at(-1)?.length ?? 0) + 1}`
}
