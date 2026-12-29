import { atom, type WritableAtom } from "nanostores"

/**
 * A value that outlives a reload and is the same in the editor and in the site inside it: the browser
 * tells each of the two documents what the other one stores.
 */
export function sharedAtom<T>(
  name: string,
  start: T,
  storage: Storage = sessionStorage,
): WritableAtom<T> {
  const key = `openotate:${name}`
  const read = (saved: string | null): T => (saved === null ? start : JSON.parse(saved))
  const value = atom<T>(read(storage.getItem(key)))
  value.listen((next) => {
    const text = JSON.stringify(next)
    if (storage.getItem(key) !== text) storage.setItem(key, text)
  })
  addEventListener("storage", (event) => {
    if (event.storageArea === storage && event.key === key) value.set(read(event.newValue))
  })
  return value
}
