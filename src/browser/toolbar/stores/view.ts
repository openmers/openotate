import type { SidePart } from "../../../shared/setup.ts"
import { sharedAtom } from "./shared.ts"

/** `components`, `layers`, `pages` and `theme` are only in the editor. */
export type View = SidePart

/** What the panel or the side of the editor shows; in the editor also a panel of the site itself. */
export const $view = sharedAtom<string>("shown", "notes")
