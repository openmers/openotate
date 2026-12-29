import type { ElementAction } from "../../shared/move.ts"
import { parseFile } from "../stamp.ts"
import { drawnBy } from "./components.ts"
import { copyCode, isPlace, removeCode } from "./moveCode.ts"
import { onPage, placesOf, readSite } from "./places.ts"

/**
 * Copies or removes an element of the page in the code; when it is all a component draws, the use
 * of that component.
 *
 * @returns `false`, with nothing changed, when it takes more: when the element comes from data, its
 * code draws others too, or it is not sure which code drew it.
 */
export function copyOrRemove(
  root: string,
  srcDir: string,
  { action, element, files }: ElementAction,
  write: (file: string, before: string, after: string) => void,
): boolean {
  const site = readSite(root, srcDir)
  const [own, ...uses] = placesOf(site, element)
  const possible = [...(own && element.count === 1 ? [own] : []), ...uses].filter((one) => {
    const markup = site.get(one.file)
    // Without the only thing a component draws, all its uses would be empty.
    return isPlace(one) && markup !== undefined && drawnBy(one, markup).length === 0
  })
  const [place, other] = onPage(possible, ({ file }) => file, files)
  if (!place || other) return false
  const next = action === "copy" ? copyCode(place) : removeCode(place)
  if (!parseFile(next, place.file)) return false
  write(place.file, place.code, next)
  return true
}
