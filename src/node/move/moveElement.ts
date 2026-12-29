import type { ElementMove } from "../../shared/move.ts"
import { parseFile } from "../stamp.ts"
import type { Element } from "./components.ts"
import { canMove, moveCode } from "./moveCode.ts"
import { onPage, placesOf, readSite } from "./places.ts"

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
  const [pair, other] = onPage(possible, ([{ file }]) => file, files)
  if (!pair || other) return false
  const { file, code } = pair[0]
  const next = moveCode(...pair, where)
  if (!parseFile(next, file)) return false
  if (next !== code) write(file, code, next)
  return true
}
