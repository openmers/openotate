import { sharedAtom } from "./shared.ts"

/** `components`, `layers`, `pages` and `theme` are only in the editor. */
export type View = "notes" | "changes" | "settings" | "components" | "layers" | "pages" | "theme"

/** What the panel or the side of the editor shows. */
export const $view = sharedAtom<View>("shown", "notes")
