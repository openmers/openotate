/** `file:line:column` that wrote the element, as the dev server marked it. */
export const sourceOf = (element: Element): string | null => element.getAttribute("data-ot-src")

/** All elements one line of code wrote, in page order. */
export const elementsFrom = (source: string): Element[] => [
  ...document.querySelectorAll(`[data-ot-src="${CSS.escape(source)}"]`),
]
