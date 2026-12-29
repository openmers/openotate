import type { ToolbarServerHelpers } from "astro/runtime/client/dev-toolbar/helpers.js"
import { atom } from "nanostores"
import type { ElementMove, MarkedElement } from "../../../shared/move.ts"
import type { ToToolbar } from "../../../shared/protocol.ts"
import { describeElement } from "../page/describeElement.ts"
import { elementsFrom, sourceOf } from "../page/source.ts"
import { hasDraft, newNote } from "./drafts.ts"
import { rememberMove } from "./keepPicked.ts"
import { texts } from "./language.ts"
import { addNote, currentPage, request } from "./notes.ts"
import { cancelPick } from "./picking.ts"
import { $view } from "./view.ts"

type Where = ElementMove["where"]

/** The element that is dragged to another place. */
export const $moving = atom<Element | null>(null)

/** Moves sent to the dev server that it did not answer yet, as the notes they may become. */
const sent = new Map<number, Parameters<typeof addNote>[0]>()
let lastId = 0

/** Has the element moved in the code; the page shows it once it has the new code. */
export function move(element: Element, where: Where, target: Element): void {
  const id = ++lastId
  // Described now: the page may have changed by the time of the answer.
  sent.set(id, {
    page: currentPage(),
    viewport: `${innerWidth}x${innerHeight}`,
    comment: texts().move[where],
    selectedText: null,
    scope: "element",
    targets: [element, target].map(describeElement),
  })
  const marks = [...document.querySelectorAll("[data-ot-src]")].map(sourceOf)
  const files = new Set(marks.map((mark) => mark?.replace(/:\d+:\d+$/, "") ?? ""))
  request("openotate:move", {
    id,
    moved: marked(element),
    target: marked(target),
    where,
    files: [...files],
  })
}

function marked(element: Element): MarkedElement {
  const source = sourceOf(element)
  const same = source ? elementsFrom(source) : []
  return { source, nth: Math.max(0, same.indexOf(element)), count: same.length }
}

export function connectMoves(server: ToolbarServerHelpers): void {
  server.on<ToToolbar["openotate:moved"]>("openotate:moved", ({ id, done }) => {
    const note = sent.get(id)
    sent.delete(id)
    if (done) rememberMove()
    if (!note || done) return
    addNote(note)
    $view.set("notes")
    if (!hasDraft(newNote)) cancelPick()
  })
  server.on("openotate:error", () => sent.clear())
}
