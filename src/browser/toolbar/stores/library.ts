import type { ToolbarServerHelpers } from "astro/runtime/client/dev-toolbar/helpers.js"
import { atom, computed } from "nanostores"
import type { Library } from "../../../shared/library.ts"
import type { ToToolbar } from "../../../shared/protocol.ts"
import { request } from "./notes.ts"
import { $editor } from "./setup.ts"
import { sharedAtom } from "./shared.ts"

/** The owner's choice; `null` until there is one. */
const $chosen = sharedAtom<Library | null>("library", null, localStorage)
/** The library that is shown; `null` when the owner has to choose, or when the editor has none. */
export const $library = computed([$chosen, $editor], (chosen, editor) =>
  chosen && editor?.sources.includes(chosen) ? chosen : (editor?.library ?? null),
)
/** The names of the components of each library, once the dev server sent them. */
export const $components = atom<Partial<Record<Library, string[]>>>({})

export function connectLibrary(server: ToolbarServerHelpers): void {
  server.on<ToToolbar["openotate:components"]>("openotate:components", ({ library, names }) =>
    $components.set({ ...$components.get(), [library]: names }),
  )
}

export function loadComponents(library: Library | null): void {
  if (library && !$components.get()[library]) request("openotate:components", { library })
}

export const chooseLibrary = (library: Library): void => $chosen.set(library)
