import { atom } from "nanostores"
import type { DropPlace } from "../page/dropPlace.ts"

/** Where the component that is dragged over the site would go. */
export const $drop = atom<DropPlace | null>(null)
