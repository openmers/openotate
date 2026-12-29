import fs from "node:fs"
import path from "node:path"
import { normalizePath } from "vite"
import type { EditResult, TextEdit } from "../../shared/protocol.ts"
import { position } from "../stamp.ts"
import { type Found, findInCode } from "./findInCode.ts"
import { findInJson, findInMarkdown, findInMdx, findInYaml } from "./findInContent.ts"

type Place = Found & { file: string; code: string; place: string }

/**
 * Changes a text of the page in the file that has it. Writes only when there is one place it can
 * come from: the element itself, else the only one in the site's source.
 */
export function editText(
  root: string,
  srcDir: string,
  { source, before, after, place }: TextEdit,
  write = (file: string, _before: string, code: string) =>
    fs.writeFileSync(path.join(root, file), code),
): EditResult {
  const places = findPlaces(root, srcDir, before)
  const direct = places.filter(({ file, element }) => element && `${file}:${element}` === source)
  const own = direct.length === 1 ? direct : places
  const [chosen, other] = place ? places.filter((one) => one.place === place) : own
  if (!chosen) return { kind: "unknown" }
  if (other) {
    const isHere = ({ file }: Place) => source?.startsWith(`${file}:`)
    const sorted = [...places.filter(isHere), ...places.filter((one) => !isHere(one))]
    return {
      kind: "choose",
      places: sorted.map((one) => ({ place: one.place, code: lineOf(one) })),
    }
  }
  const { file, code, start, end } = chosen
  write(file, code, code.slice(0, start) + chosen.write(after) + code.slice(end))
  return { kind: "written" }
}

function findPlaces(root: string, srcDir: string, text: string): Place[] {
  // No need to parse a file without the longest word of the text.
  const [word = ""] = (text.match(/[\p{L}\p{N}]+/gu) ?? []).sort((a, b) => b.length - a.length)
  return fs.readdirSync(srcDir, { recursive: true, withFileTypes: true }).flatMap((entry) => {
    const find = entry.isFile() && finderFor(entry.name)
    if (!find) return []
    const full = path.join(entry.parentPath, entry.name)
    const code = fs.readFileSync(full, "utf8")
    if (!code.includes(word)) return []
    const file = normalizePath(path.relative(root, full))
    return find(code, file, text).map((found) => ({
      ...found,
      file,
      code,
      place: `${file}:${position(code, found.start)}`,
    }))
  })
}

function finderFor(name: string): ((code: string, file: string, text: string) => Found[]) | null {
  if (/\.(astro|[cm]?[jt]sx?)$/.test(name)) return findInCode
  if (/\.mdx$/.test(name)) return (code, _, text) => findInMdx(code, text)
  if (/\.md$/.test(name)) return (code, _, text) => findInMarkdown(code, text)
  if (/\.ya?ml$/.test(name)) return (code, _, text) => findInYaml(code, text)
  if (/\.json$/.test(name)) return (code, _, text) => findInJson(code, text)
  return null
}

const lineOf = ({ code, start }: Place): string => {
  const from = code.lastIndexOf("\n", start - 1) + 1
  const to = code.indexOf("\n", start)
  return code
    .slice(from, to < 0 ? undefined : to)
    .trim()
    .slice(0, 200)
}
