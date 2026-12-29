import { atom } from "nanostores"

export type View = "notes" | "changes" | "settings"

const key = "openotate:view"
const saved = sessionStorage.getItem(key)

/** What the panel shows. Kept over a reload, which undoing a change can cause. */
export const $view = atom<View>(saved === "changes" || saved === "settings" ? saved : "notes")
$view.listen((view) => sessionStorage.setItem(key, view))
