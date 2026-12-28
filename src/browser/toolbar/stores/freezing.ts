import { atom } from "nanostores"
import { freezeAnimations } from "../page/freezeAnimations.ts"

export const $frozen = atom(false)

let resume = () => {}

export function toggleFrozen(): void {
  if ($frozen.get()) {
    unfreeze()
    return
  }
  resume = freezeAnimations()
  $frozen.set(true)
}

export function unfreeze(): void {
  resume()
  resume = () => {}
  $frozen.set(false)
}
