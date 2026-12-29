import { openingElements, parseFile, position } from "../stamp.ts"

type Element = { place: string; keys: string[] }

/**
 * Tells where each element of the old code is in the new code, both as `line:column`. An element
 * that was taken out is not in the answer; one that was replaced points at what came instead.
 *
 * @returns `null` when one of the two does not parse, as in the middle of an edit.
 */
export function movedPlaces(
  file: string,
  before: string,
  after: string,
): Map<string, string> | null {
  const old = elementsOf(file, before)
  const now = elementsOf(file, after)
  if (!old || !now) return null
  const pairs = new Map(pair(old, now, 0))
  // One that went to another place is out of order, so it is still left over.
  const left = new Set(now)
  for (const to of pairs.values()) left.delete(to)
  for (const from of old) {
    if (pairs.has(from)) continue
    const to = [...left].find(({ keys }) => keys[0] === from.keys[0])
    if (!to) continue
    pairs.set(from, to)
    left.delete(to)
  }
  return new Map([...pairs].map(([from, to]) => [from.place, to.place]))
}

function elementsOf(file: string, code: string): Element[] | null {
  const tree = parseFile(code, file)
  if (!tree) return null
  return [...openingElements(tree)].map(({ name, start, end }) => {
    const text = code.indexOf("<", end)
    return {
      place: position(code, start),
      // From the surest sign that two elements are the same to the weakest.
      keys: [
        code.slice(start, text < 0 ? undefined : text).trim(),
        code.slice(start, end),
        code.slice(name.start, name.end),
      ],
    }
  })
}

/** Pairs what is equal by one key, and then what is left between those pairs by the next key. */
function pair(old: Element[], now: Element[], key: number): [Element, Element][] {
  if (old.length === 0 || now.length === 0) return []
  if (key === 3) {
    // Nothing alike is left: as many as before means they were replaced one by one.
    return old.length === now.length ? old.map((from, i) => [from, now[i] as Element]) : []
  }
  const pairs: [Element, Element][] = []
  let [oldStart, nowStart] = [0, 0]
  for (const [i, j] of [...common(old, now, key), [old.length, now.length] as const]) {
    pairs.push(...pair(old.slice(oldStart, i), now.slice(nowStart, j), key + 1))
    const [from, to] = [old[i], now[j]]
    if (from && to) pairs.push([from, to])
    oldStart = i + 1
    nowStart = j + 1
  }
  return pairs
}

/** The indexes of the longest common subsequence. */
function common(old: Element[], now: Element[], key: number): [number, number][] {
  const same = (i: number, j: number) => old[i]?.keys[key] === now[j]?.keys[key]
  const length = Array.from({ length: old.length + 1 }, () => new Uint32Array(now.length + 1))
  const at = (i: number, j: number) => length[i]?.[j] ?? 0
  for (let i = old.length - 1; i >= 0; i--) {
    const row = length[i] as Uint32Array
    for (let j = now.length - 1; j >= 0; j--) {
      row[j] = same(i, j) ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1))
    }
  }
  const found: [number, number][] = []
  for (let i = 0, j = 0; i < old.length && j < now.length; ) {
    if (same(i, j)) found.push([i++, j++])
    else if (at(i + 1, j) >= at(i, j + 1)) i++
    else j++
  }
  return found
}
