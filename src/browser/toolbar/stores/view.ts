import { sharedAtom } from "./shared.ts"

/** `components`, `layers` and `pages` are only in the editor. */
export type View = "notes" | "changes" | "settings" | "components" | "layers" | "pages"

/** What the panel or the side of the editor shows. */
export const $view = sharedAtom<View>("shown", "notes")
