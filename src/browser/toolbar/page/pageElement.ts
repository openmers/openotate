export const toolbarTag = "astro-dev-toolbar"

/** Whether an event comes from the dev toolbar, so also from Openotate itself. */
export const isToolbar = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest(toolbarTag) !== null

/** The element a note can be about; `null` for the toolbar and for the page as a whole. */
export function pageElement(target: EventTarget | null): Element | null {
  if (!(target instanceof Element) || isToolbar(target)) return null
  if (target === document.documentElement || target === document.body) return null
  // The parts of an icon are never what someone points at.
  return target.closest("svg") ?? target
}
