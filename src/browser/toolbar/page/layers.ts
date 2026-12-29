import { toolbarTag } from "./pageElement.ts"
import { sourceOf } from "./source.ts"

const unseen = `script, style, link, meta, template, noscript, vite-error-overlay, ${toolbarTag}`
/** Astro puts these around React components; they have no box and no place in the code. */
const wrappers = "astro-island, astro-slot"

/** The elements directly in another one, as the owner sees them. */
export const layersIn = (element: Element): Element[] =>
  // The parts of an icon are never what someone looks for.
  element.localName === "svg"
    ? []
    : [...element.children].flatMap((child) =>
        child.matches(unseen) ? [] : child.matches(wrappers) ? layersIn(child) : [child],
      )

/** The elements next to one, with itself, and what they are in. */
export function around(element: Element): { parent: Element; siblings: Element[] } | null {
  const parent = element.parentElement?.closest(`:not(${wrappers})`)
  return parent ? { parent, siblings: layersIn(parent) } : null
}

const fileOf = (element: Element | null): string | null =>
  (element && sourceOf(element)?.replace(/:\d+:\d+$/, "")) ?? null

/** The component an element starts, by its slot or by the file it is in, and the text right in it. */
export function layerName(element: Element): { component: string | null; text: string } {
  const slot = element.getAttribute("data-slot")
  const file = fileOf(element)
  const around = fileOf(element.parentElement?.closest("[data-ot-src]") ?? null)
  // A page puts what it writes itself into its layout, and is no component.
  const starts = file !== null && file !== around && !/(^|\/)(pages|layouts)\//.test(file)
  const name = starts ? file.replace(/^.*\//, "").replace(/\.\w+$/, "") : null
  const text = [...element.childNodes]
    .map((node) => (node.nodeType === 3 ? (node.nodeValue ?? "") : ""))
    .join(" ")
  return { component: slot ?? name, text: text.replace(/\s+/g, " ").trim().slice(0, 80) }
}
