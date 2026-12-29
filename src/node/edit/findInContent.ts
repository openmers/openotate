import type { Found } from "./findInCode.ts"
import { markdownPattern, writeMarkdown } from "./textForms.ts"

const isNumber = (text: string) => /^[\d.-]+$/.test(text)

export function findInJson(code: string, text: string): Found[] {
  const value = JSON.stringify(text)
  const found: Found[] = []
  for (let at = code.indexOf(value); at >= 0; at = code.indexOf(value, at + 1)) {
    const end = at + value.length
    // The name of a property, or the end of a longer string.
    if (/^\s*:/.test(code.slice(end)) || code[at - 1] === "\\") continue
    found.push({ start: at, end, element: null, write: JSON.stringify })
  }
  return found
}

/** Finds a value that is on one line, as in the frontmatter of a post. */
export function findInYaml(code: string, text: string): Found[] {
  const forms = [text, JSON.stringify(text), `'${text.replaceAll("'", "''")}'`]
  const lines = code.matchAll(/^([ \t]*(?:- +)?(?:[\w-]+: +)?)(\S.*?)[ \t]*\r?$/gm)
  return [...lines].flatMap(({ index, 1: name = "", 2: value = "" }) => {
    if (!name.trim() || !forms.includes(value)) return []
    const start = index + name.length
    // Quotes would turn a number into a text.
    const write = (next: string) =>
      value === text && isNumber(text) && isNumber(next) ? next : JSON.stringify(next)
    return [{ start, end: start + value.length, element: null, write }]
  })
}

/** Finds a text that fills a line or paragraph, or the part of one between two marks. */
export function findInMarkdown(code: string, text: string): Found[] {
  const head = /^---\r?\n[\s\S]*?\n---[ \t]*(?=\r?\n|$)/.exec(code)?.[0] ?? ""
  const marks = "[#>*_`~[\\]|-]|\\]\\([^)\\n]*\\)|^[ \\t]*\\d+\\."
  const run = new RegExp(
    `(?<=^[ \\t]*|(?:${marks})[ \\t]*)${markdownPattern(text)}(?=[ \\t]*(?:\\\\?\\r?$|[*_\`~[\\]|<]))`,
    "gm",
  )
  return [
    ...findInYaml(head, text),
    ...[...code.matchAll(run)]
      .filter(({ index }) => index >= head.length)
      .map(({ 0: { length }, index }) => ({
        start: index,
        end: index + length,
        element: null,
        // Code shows a backslash as it is.
        write: code[index - 1] === "`" ? (next: string) => next : writeMarkdown,
      })),
  ]
}
