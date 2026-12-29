/** `--name: value` in a style sheet; `block` is what it stands in, such as `:root` or `@theme inline`. */
export type Declaration = { block: string; name: string; value: string; start: number; end: number }

/** All custom properties of a style sheet, with the place of each value. */
export function cssVariables(css: string): Declaration[] {
  const found: Declaration[] = []
  const blocks: string[] = []
  let from = 0
  const read = (to: number) => {
    const [, before = "", name, space = "", raw = ""] =
      /^((?:\s|\/\*[\s\S]*?\*\/)*)(--[\w-]+)(\s*:\s*)([\s\S]*)$/.exec(css.slice(from, to)) ?? []
    if (!name) return
    const start = from + before.length + name.length + space.length
    const value = raw.trimEnd()
    found.push({ block: blocks.join(" "), name, value, start, end: start + value.length })
  }
  // Comments, strings and `url(…)` can hold the signs that end a declaration.
  const signs = /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\([^)]*\)|[;{}]/g
  for (const { 0: sign, index } of css.matchAll(signs)) {
    if (sign.length > 1) continue
    if (sign === "{") {
      const block = css.slice(from, index).replace(/\/\*[\s\S]*?\*\//g, "")
      blocks.push(block.replace(/\s+/g, " ").trim())
    } else {
      read(index)
      if (sign === "}") blocks.pop()
    }
    from = index + 1
  }
  return found
}
