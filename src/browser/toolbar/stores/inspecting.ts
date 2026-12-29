import { atom } from "nanostores"
import type { Target } from "../../../shared/note.ts"
import { describeElement } from "../page/describeElement.ts"
import { findAgain } from "../page/findAgain.ts"
import { hasDraft, newNote } from "./drafts.ts"
import { $frame } from "./editor.ts"
import { currentPage } from "./notes.ts"
import { $hovered, cancelPick } from "./picking.ts"

/** The element of the site whose layer and properties the editor shows. */
export const $inspected = atom<Element | null>(null)
/** Goes up when the elements or classes of the site change. */
export const $siteChanges = atom(0)

const key = "openotate:inspected"
type Kept = { page: string; target: Target }

// The editor and the site are two documents of one origin, so an event can bring an element along.
const tell = (window: Window | null | undefined, event: string, detail?: unknown) =>
  window?.dispatchEvent(new CustomEvent(`openotate:${event}`, { detail }))
const hear = <T>(event: string, handle: (detail: T) => void) =>
  addEventListener(`openotate:${event}`, (sent) => handle((sent as CustomEvent<T>).detail))

/** In the site. */
export function inspect(element: Element | null): void {
  $inspected.set(element)
  if (element) {
    const kept: Kept = { page: currentPage(), target: describeElement(element) }
    sessionStorage.setItem(key, JSON.stringify(kept))
  } else sessionStorage.removeItem(key)
  tell(parent, "inspected", element)
}

/** Finds the element again after a change of the code loaded the site again. */
function inspectAgain(): void {
  const { page, target }: Partial<Kept> = JSON.parse(sessionStorage.getItem(key) ?? "{}")
  inspect(target && page === currentPage() ? findAgain(target) : null)
}

/** In the site: shows the editor what is there and does what it asks. */
export function connectSite(): void {
  hear<Element | null>("select", (element) => {
    inspect(element)
    element?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  })
  hear("restyle", () => {
    // The place to write a note is in the way of what changes.
    if (!hasDraft(newNote)) cancelPick()
  })
  hear<Element | null>("point", (element) => $hovered.set(element))
  inspectAgain()

  let waiting = 0
  new MutationObserver(() => {
    if (waiting) return
    waiting = window.setTimeout(() => {
      waiting = 0
      if ($inspected.get()?.isConnected === false) inspectAgain()
      tell(parent, "site-changed")
    }, 200)
  }).observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributeFilter: ["class", "data-ot-src"],
  })
  tell(parent, "site-changed")
}

/** In the editor. */
export function connectSiteFrame(): void {
  hear<Element | null>("inspected", (element) => $inspected.set(element))
  hear("site-changed", () => $siteChanges.set($siteChanges.get() + 1))
}

export const selectInSite = (element: Element | null): void => {
  tell($frame.get()?.contentWindow, "select", element)
}
export const restyleInSite = (): void => {
  tell($frame.get()?.contentWindow, "restyle")
}
export const pointInSite = (element: Element | null): void => {
  tell($frame.get()?.contentWindow, "point", element)
}
