import { atom } from "nanostores"

/**
 * Where the owner put the panel, in pixels from the left and from the nearer of the top and the
 * bottom of the window: from there it has room to grow.
 */
export type Place = { left: number; side: "top" | "bottom"; distance: number }

const key = "openotate:place"

/** `null` until the owner moves it. */
export const $place = atom<Place | null>(JSON.parse(localStorage.getItem(key) ?? "null"))
$place.listen((place) => localStorage.setItem(key, JSON.stringify(place)))
