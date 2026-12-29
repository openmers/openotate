import { atom } from "nanostores"
import { sharedAtom } from "./shared.ts"
import { $view } from "./view.ts"

export const frameName = "openotate-site"
const key = "openotate:editor"

/**
 * What this document is: the `editor` around the site, the `site` in the editor's frame, or a `page`
 * with only the panel. It stays the same until the document is loaded again.
 */
export const role =
  parent !== window && window.name === frameName
    ? "site"
    : localStorage.getItem(key) === "true"
      ? "editor"
      : "page"

export function turnEditor(on: boolean): void {
  localStorage.setItem(key, String(on))
  if (on) $view.set("components")
  location.reload()
}

/** Whether the site in the editor answers to the pointer itself, instead of taking notes. */
export const $trying = sharedAtom("trying", false)

export const devices = { full: null, desktop: 1440, tablet: 768, phone: 390 } as const
export type Device = keyof typeof devices
export const $device = sharedAtom<Device>("device", "full")

/** The site's document, for what only the browser knows about it. */
export const $frame = atom<HTMLIFrameElement | null>(null)

const sayEvent = "openotate:say"

/** Leaves a note about the whole page that is open in the editor. */
export const sayAboutPage = (text: string): void => {
  $frame.get()?.contentWindow?.dispatchEvent(new CustomEvent(sayEvent, { detail: text }))
}
export const onSay = (handle: (text: string) => void): void =>
  addEventListener(sayEvent, (event) => handle((event as CustomEvent<string>).detail))
