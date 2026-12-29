import fs from "node:fs"
import path from "node:path"
import { normalizePath } from "vite"
import type { ElementMove, MarkedElement } from "../../shared/move.ts"
import { parseFile, position } from "../stamp.ts"
import { drawnBy, type Element, localNames, type Markup, readMarkup, tagOf } from "./components.ts"
import { canMove, moveCode } from "./moveCode.ts"

type Site = ReadonlyMap<string, Markup>

/**
 * Moves an element of the page in the code. An element that is all a component draws moves with the
 * component, in the file that uses it.
 *
 * @returns `false`, with nothing changed, when it takes more than moving code: when the two are in
 * different files, come from data, or it is not sure which code drew them.
 */
export function moveElement(
  root: string,
  srcDir: string,
  { moved, target, where, files }: ElementMove,
  write: (file: string, before: string, after: string) => void,
): boolean {
  const site = readSite(root, srcDir)
  const [own, ...outer] = placesOf(site, moved)
  const [ownTarget, ...outerTargets] = placesOf(site, target)
  // Code that drew more than one element of the page: only two in the same copy belong together.
  const isCopy = moved.count > 1 || target.count > 1
  const sameCopy = moved.count === target.count && moved.nth === target.nth
  const pairs: [Element, Element][] = []
  if (own && ownTarget && (!isCopy || sameCopy)) pairs.push([own, ownTarget])
  const direct = pairs.filter(([a, b]) => canMove(a, b, where))
  // What is dropped into a component's element belongs into the component's own file.
  if (where !== "inside") {
    for (const a of [...(own && moved.count === 1 ? [own] : []), ...outer]) {
      for (const b of [...(ownTarget && target.count === 1 ? [ownTarget] : []), ...outerTargets]) {
        if (a !== own || b !== ownTarget) pairs.push([a, b])
      }
    }
  }
  const possible = direct.length > 0 ? direct : pairs.filter(([a, b]) => canMove(a, b, where))
  // Other pages can use the same two components.
  const here = possible.filter(([{ file }]) => files.includes(file))
  const [pair, other] = here.length > 0 ? here : possible
  if (!pair || other) return false
  const { file, code } = pair[0]
  const next = moveCode(...pair, where)
  if (!parseFile(next, file)) return false
  if (next !== code) write(file, code, next)
  return true
}

/** Where the code of an element is: itself, then the components it is all of, from the inside out. */
function placesOf(site: Site, { source, nth, count }: MarkedElement): Element[] {
  const [, file = "", place = ""] = /^(.+?):(\d+:\d+)$/.exec(source ?? "") ?? []
  const own = site
    .get(file)
    ?.elements.find(({ code, node }) => position(code, node.start) === place)
  if (!own) return []
  const found = [own]
  // The list grows while it is read. A single use that drew several elements is itself in a component
  // that is used several times: not the place, but on the way to it.
  const way = [own]
  for (const element of way) {
    const markup = site.get(element.file)
    const names = markup ? drawnBy(element, markup) : []
    if (names.length === 0) continue
    for (const [user, other] of site) {
      const locals = localNames(other, user, element.file, names)
      const uses = other.elements.filter((one) => locals.includes(tagOf(one)))
      const place = uses.length === count ? uses[nth] : undefined
      const next = place ?? (uses.length === 1 ? uses[0] : undefined)
      if (!next || way.includes(next)) continue
      way.push(next)
      if (place) found.push(place)
    }
  }
  return found
}

function readSite(root: string, srcDir: string): Site {
  return new Map(
    fs
      .readdirSync(srcDir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.(astro|[jt]sx)$/.test(entry.name))
      .map((entry) => {
        const full = path.join(entry.parentPath, entry.name)
        const file = normalizePath(path.relative(root, full))
        return [file, readMarkup(file, fs.readFileSync(full, "utf8"))]
      }),
  )
}
