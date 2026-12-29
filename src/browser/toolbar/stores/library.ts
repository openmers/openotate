import type { ToolbarServerHelpers } from "astro/runtime/client/dev-toolbar/helpers.js"
import { atom } from "nanostores"
import type { Library } from "../../../shared/library.ts"
import type { ToToolbar } from "../../../shared/protocol.ts"
import { request } from "./notes.ts"
import { sharedAtom } from "./shared.ts"

/** The owner's choice; `null` until there is one. */
const $chosen = sharedAtom<Library | null>("library", null, localStorage)
/** `undefined` until the dev server answers; a `library` of `null` means that the owner has to choose. */
export const $components = atom<ToToolbar["openotate:components"] | undefined>()

export function connectLibrary(server: ToolbarServerHelpers): void {
  server.on<ToToolbar["openotate:components"]>("openotate:components", (components) => {
    // The answer goes to every open page.
    const chosen = $chosen.get()
    if (!chosen || components.library === chosen) $components.set(components)
  })
}

export const loadComponents = (): void =>
  request("openotate:components", { library: $chosen.get() })

export function chooseLibrary(library: Library): void {
  $chosen.set(library)
  $components.set(undefined)
  loadComponents()
}
