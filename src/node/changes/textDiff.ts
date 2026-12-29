import { diffLines } from "diff"
import type { Hunk } from "../../shared/change.ts"

const far = 200

/** The pieces that differ, without what is the same at their ends. */
export function diffText(before: string, after: string): Hunk[] {
  const hunks: Hunk[] = []
  let removed = ""
  let added = ""
  let end = 0
  const close = () => {
    if (removed === added) return
    const same = (from: string, to: string) => {
      let count = 0
      while (count < from.length && count < to.length && from[count] === to[count]) count++
      return count
    }
    const head = same(removed, added)
    const reversed = (text: string) => text.slice(head).split("").reverse().join("")
    const tail = same(reversed(removed), reversed(added))
    const start = end - added.length + head
    hunks.push({
      before: removed.slice(head, removed.length - tail),
      after: added.slice(head, added.length - tail),
      left: after.slice(Math.max(0, start - far), start),
      right: after.slice(end - tail, end - tail + far),
    })
  }
  for (const part of diffLines(before, after)) {
    if (part.removed) removed += part.value
    else if (part.added) {
      added += part.value
      end += part.value.length
    } else {
      close()
      removed = ""
      added = ""
      end += part.value.length
    }
  }
  close()
  return hunks
}

/** How much of the text on each side has to be the same, from the surest to the weakest. */
const surroundings = [
  [far, far],
  [40, 40],
  // Something near it changed since, but not right next to it.
  [far, 8],
  [8, far],
  [40, 8],
  [8, 40],
  [8, 8],
] as const

/** Takes the pieces out of the code as it is now, or gives `null` when one cannot be told for sure. */
export function undoText(code: string, hunks: readonly Hunk[]): string | null {
  const places = hunks.map((hunk) => ({ hunk, start: find(code, hunk) }))
  let result = code
  let limit = code.length
  for (const { hunk, start } of places.reverse()) {
    if (start === null || start + hunk.after.length > limit) return null
    result = result.slice(0, start) + hunk.before + result.slice(start + hunk.after.length)
    limit = start
  }
  return result
}

function find(code: string, { after, left, right }: Hunk): number | null {
  for (const [before, behind] of surroundings) {
    const start = left.slice(-before)
    const text = start + after + right.slice(0, behind)
    const at = text ? code.indexOf(text) : 0
    if (at >= 0 && (!text || code.indexOf(text, at + 1) < 0)) return at + start.length
  }
  return null
}
