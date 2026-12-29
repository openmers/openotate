import type { Target } from "../../../shared/note.ts"
import { textOf } from "./describeElement.ts"
import { elementsFrom } from "./source.ts"

/**
 * Finds an element after a reload that may have changed the page and its source lines: where it
 * was with the same text, then anywhere with the same text, then where it was with another text.
 */
export function findAgain({ tag, text, selector, source, nth }: Target): Element | null {
  const places = [document.querySelector(selector), source && elementsFrom(source)[nth]].filter(
    (element) => element instanceof Element && element.localName === tag,
  ) as Element[]
  const same = (element: Element) => textOf(element) === text
  return (
    places.find(same) ??
    (text ? [...document.querySelectorAll(tag)].find(same) : undefined) ??
    places[0] ??
    null
  )
}
