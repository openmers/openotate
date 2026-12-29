import type { NewNote, Target } from "../../../shared/note.ts"
import { selectorFor } from "./selectorFor.ts"
import { elementsFrom, sourceOf } from "./source.ts"
import { variablesOf } from "./variablesOf.ts"

const clip = (text: string, length: number) =>
  text.length > length ? `${text.slice(0, length)}…` : text

export const textOf = (element: Element): string =>
  clip((element.textContent ?? "").replace(/\s+/g, " ").trim(), 200)

/** Collects what an agent needs to find the element in the code. */
export function describeElement(element: Element): NewNote["targets"][number] {
  const source = sourceOf(element)
  const { x, y, width, height } = element.getBoundingClientRect()
  return {
    tag: element.localName,
    source,
    inside: source ? null : (element.closest("[data-ot-src]")?.getAttribute("data-ot-src") ?? null),
    nth: source ? elementsFrom(source).indexOf(element) : 0,
    selector: selectorFor(element),
    text: textOf(element),
    classes: clip(element.getAttribute("class") ?? "", 2000),
    html: clip(
      element.outerHTML.replace(
        / data-ot-src="[^"]*"|<astro-dev-toolbar.*?<\/astro-dev-toolbar>/gs,
        "",
      ),
      1000,
    ),
    box: { x: Math.round(x + scrollX), y: Math.round(y + scrollY), width, height },
    component: componentOf(element),
    island: islandOf(element),
    variables: variablesOf(element),
  }
}

/** The shadcn component that drew the element. */
export function componentOf(element: Element): Target["component"] {
  const slot = element.getAttribute("data-slot")
  if (!slot) return null
  return {
    slot,
    variant: element.getAttribute("data-variant"),
    size: element.getAttribute("data-size"),
  }
}

function islandOf(element: Element): Target["island"] {
  const island = element.closest("astro-island")
  if (!island) return null
  return {
    component: island.getAttribute("component-url") ?? "",
    directive: island.getAttribute("client") ?? "",
  }
}
