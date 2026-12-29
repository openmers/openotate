import fs from "node:fs"
import path from "node:path"
import { normalizePath } from "vite"
import type { ThemeVariable, VariableEdit } from "../../shared/theme.ts"
import { cssVariables, type Declaration } from "./cssVariables.ts"

type Placed = Declaration & { file: string; code: string }

/** Where the values of the site's theme are written: its colors and `--radius`. */
export function themeVariables(root: string, srcDir: string): ThemeVariable[] {
  const all = declarationsIn(root, srcDir)
  const values = (variable: string) =>
    all
      .filter(({ name }) => name === variable)
      .map(({ file, block, value }) => ({ file, block, value }))
  const place = (variable: string) => all.findIndex(({ name }) => name === variable)
  const colors = all.flatMap(({ name, block }) =>
    block.startsWith("@theme") && name.startsWith("--color-") ? [name.slice(8)] : [],
  )
  const wanted = [
    ...[...new Set(colors)]
      .map((name) => ({ name, variable: holderOf(`--color-${name}`, all), color: true }))
      // As the style sheet has them: shadcn starts with the ones that matter most.
      .sort((a, b) => place(a.variable) - place(b.variable)),
    { name: "radius", variable: "--radius", color: false },
  ]
  return wanted
    .map((one) => ({ ...one, values: values(one.variable) }))
    .filter((one) => one.values.length > 0)
}

/** shadcn writes `--color-primary: var(--primary)`, and the color itself in `--primary`. */
function holderOf(variable: string, all: Declaration[], seen: string[] = []): string {
  const own = all.find(({ name }) => name === variable)
  const [, next] = /^(?:\w+\()?var\((--[\w-]+)\)\)?$/.exec(own?.value ?? "") ?? []
  if (!next || seen.includes(next) || !all.some(({ name }) => name === next)) return variable
  return holderOf(next, all, [...seen, variable])
}

/** @throws when the variable is not there any more. */
export function editVariable(
  root: string,
  srcDir: string,
  { file, block, variable, value }: VariableEdit,
  write: (file: string, before: string, after: string) => void,
): void {
  // Of two in one block the last one counts.
  const place = declarationsIn(root, srcDir).findLast(
    (one) => one.file === file && one.block === block && one.name === variable,
  )
  if (!place) throw new Error(`${file} has no ${variable} in ${block}`)
  const { code, start, end } = place
  if (place.value !== value) write(file, code, code.slice(0, start) + value + code.slice(end))
}

function declarationsIn(root: string, srcDir: string): Placed[] {
  return fs
    .readdirSync(srcDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".css"))
    .flatMap((entry) => {
      const full = path.join(entry.parentPath, entry.name)
      const code = fs.readFileSync(full, "utf8")
      const file = normalizePath(path.relative(root, full))
      return cssVariables(code).map((one) => ({ ...one, file, code }))
    })
}
