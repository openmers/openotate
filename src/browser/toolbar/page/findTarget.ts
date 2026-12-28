import type { Target } from "../../../shared/note.ts"
import { elementsFrom } from "./source.ts"

const found = new WeakMap<Target, Element>()

/**
 * Finds the element of a note on the page as it is now.
 *
 * The source line moves when the agent edits the file, so the selector is the second try.
 */
export function findTarget(target: Target): Element | null {
  const last = found.get(target)
  if (last?.isConnected) return last
  const bySource = target.source ? elementsFrom(target.source)[target.nth] : undefined
  const element = bySource ?? document.querySelector(target.selector)
  if (element?.localName !== target.tag) return null
  found.set(target, element)
  return element
}
