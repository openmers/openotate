import type { Note } from "../../../shared/note.ts"
import { elementsFrom, sourceOf } from "./source.ts"

type PlacedTarget = Note["targets"][number]

const found = new WeakMap<PlacedTarget, Element>()

/**
 * Finds the element of a note on the page as it is now.
 *
 * The dev server keeps the source right when the file changes, but the page can be a moment behind;
 * until it has the new source, the selector is the second try.
 */
export function findTarget(target: PlacedTarget): Element | null {
  if (target.gone) return null
  const last = found.get(target)
  if (last?.isConnected && sourceOf(last) === target.source) return last
  const bySource = target.source ? elementsFrom(target.source)[target.nth] : undefined
  const bySelector = () => {
    const element = document.querySelector(target.selector)
    return element?.localName === target.tag ? element : null
  }
  const element = bySource ?? bySelector()
  if (!element) return null
  found.set(target, element)
  return element
}
