import { around } from "./layers.ts"
import { pageElement } from "./pageElement.ts"

export type DropPlace = {
  element: Element
  where: "before" | "after" | "inside"
  /** Whether the element has its neighbors beside it, not above and below. */
  beside: boolean
}

const cannotHold = "svg, img, picture, video, iframe, input, textarea, select, button, a, p, hr"

/**
 * Where something dropped at a point goes. The edges of an element mean next to it; its middle means
 * inside, when it holds other elements or nothing yet.
 *
 * @param moved the element that is dragged. Next to the ones beside it comes first: these are often
 * filled to the edge by what is in them, and changing their order is what most moves are for.
 */
export function dropPlace(x: number, y: number, moved?: Element): DropPlace | null {
  // A link that covers its card with `::after` is under the pointer far outside its own box.
  const under = document.elementsFromPoint(x, y).find((element) => {
    const box = element.getBoundingClientRect()
    return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
  })
  const element = pageElement(under ?? null)
  if (!element) return null
  if (!moved) return placeAt(element, x, y)
  const { parent, siblings } = around(moved) ?? {}
  if (moved.contains(element) || element === parent) return null
  const index = siblings?.indexOf(moved) ?? -1
  const sibling = siblings?.find((one) => one.contains(element))
  // Something as wide, such as another section of the page, is hardly meant to go into it.
  const isWide = sibling && widthOf(moved) > widthOf(sibling) * 0.75
  const place = sibling && placeAt(sibling, x, y, isWide)
  const chosen = place && place.where !== "inside" ? place : placeAt(element, x, y)
  // Between it and its neighbor it is already, so it goes to the other side of that one.
  if (chosen.where === "inside") return chosen
  if (chosen.element === siblings?.[index - 1]) return { ...chosen, where: "before" }
  if (chosen.element === siblings?.[index + 1]) return { ...chosen, where: "after" }
  return chosen
}

const widthOf = (element: Element) => element.getBoundingClientRect().width

function placeAt(element: Element, x: number, y: number, onlyBeside = false): DropPlace {
  const box = element.getBoundingClientRect()
  const beside = isBeside(element, box)
  const part = beside ? (x - box.left) / box.width : (y - box.top) / box.height
  const holds =
    !element.matches(cannotHold) && (element.childElementCount > 0 || !element.textContent?.trim())
  if (!onlyBeside && holds && part > 0.25 && part < 0.75)
    return { element, where: "inside", beside }
  const first = beside && getComputedStyle(element).direction === "rtl" ? part > 0.5 : part < 0.5
  return { element, where: first ? "before" : "after", beside }
}

/** Whether the element has its neighbors beside it, not above and below. */
export function isBeside(element: Element, box = element.getBoundingClientRect()): boolean {
  const other = element.previousElementSibling ?? element.nextElementSibling
  if (!other || pageElement(other) === null) return false
  const next = other.getBoundingClientRect()
  const sameRow = next.top < box.bottom && next.bottom > box.top
  return next.width > 0 && sameRow && (next.right <= box.left || next.left >= box.right)
}
