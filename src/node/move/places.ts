import fs from "node:fs"
import path from "node:path"
import { normalizePath } from "vite"
import type { MarkedElement } from "../../shared/move.ts"
import { position } from "../stamp.ts"
import { drawnBy, type Element, localNames, type Markup, readMarkup, tagOf } from "./components.ts"

type Site = ReadonlyMap<string, Markup>

/** Those in files that wrote something on the page, if any: other pages can use the same components. */
export function onPage<T>(all: T[], fileOf: (one: T) => string, files: string[]): T[] {
  const here = all.filter((one) => files.includes(fileOf(one)))
  return here.length > 0 ? here : all
}

/** Where the code of an element is: itself, then the components it is all of, from the inside out. */
export function placesOf(site: Site, { source, nth, count }: MarkedElement): Element[] {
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

export function readSite(root: string, srcDir: string): Site {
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
