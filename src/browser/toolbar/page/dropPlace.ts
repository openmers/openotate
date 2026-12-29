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
 */
export function dropPlace(x: number, y: number): DropPlace | null {
  // A link that covers its card with `::after` is under the pointer far outside its own box.
  const under = document.elementsFromPoint(x, y).find((element) => {
    const box = element.getBoundingClientRect()
    return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
  })
  const element = pageElement(under ?? null)
  if (!element) return null
  const box = element.getBoundingClientRect()
  const beside = isBeside(element, box)
  const part = beside ? (x - box.left) / box.width : (y - box.top) / box.height
  const holds =
    !element.matches(cannotHold) && (element.childElementCount > 0 || !element.textContent?.trim())
  if (holds && part > 0.25 && part < 0.75) return { element, where: "inside", beside }
  const first = beside && getComputedStyle(element).direction === "rtl" ? part > 0.5 : part < 0.5
  return { element, where: first ? "before" : "after", beside }
}

function isBeside(element: Element, box: DOMRect): boolean {
  const other = element.previousElementSibling ?? element.nextElementSibling
  if (!other || pageElement(other) === null) return false
  const next = other.getBoundingClientRect()
  const sameRow = next.top < box.bottom && next.bottom > box.top
  return next.width > 0 && sameRow && (next.right <= box.left || next.left >= box.right)
}
