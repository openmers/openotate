import type { ToolbarServerHelpers } from "astro/runtime/client/dev-toolbar/helpers.js"
import { atom } from "nanostores"
import type { ElementMove, MarkedElement } from "../../../shared/move.ts"
import type { ToToolbar } from "../../../shared/protocol.ts"
import { describeElement } from "../page/describeElement.ts"
import { elementsFrom, sourceOf } from "../page/source.ts"
import { hasDraft, newNote } from "./drafts.ts"
import { role } from "./editor.ts"
import { inspect } from "./inspecting.ts"
import { rememberMove } from "./keepPicked.ts"
import { texts } from "./language.ts"
import { addNote, currentPage, request } from "./notes.ts"
import { cancelPick } from "./picking.ts"
import { $view } from "./view.ts"

/** The element that is dragged to another place. */
export const $moving = atom<Element | null>(null)

/** What was sent to the dev server and not answered yet. */
const sent = new Map<number, { note: Parameters<typeof addNote>[0]; isMove: boolean }>()
let lastId = 0

/** Has the element moved in the code; the page shows it once it has the new code. */
export function move(element: Element, where: ElementMove["where"], target: Element): void {
  const common = prepare(texts().move[where], [element, target], true)
  request("openotate:move", { ...common, moved: marked(element), target: marked(target), where })
}

export function copyElement(element: Element): void {
  const common = prepare(texts().copyNote, [element])
  request("openotate:element", { ...common, action: "copy", element: marked(element) })
}

export function removeElement(element: Element): void {
  const common = prepare(texts().removeNote, [element])
  request("openotate:element", { ...common, action: "remove", element: marked(element) })
  // Else another element in its place would be chosen once the page is loaded again.
  cancelPick()
  if (role === "site") inspect(null)
}

/** Keeps the note it becomes when it takes more; described now, as the page may be another by then. */
function prepare(comment: string, elements: Element[], isMove = false) {
  const id = ++lastId
  const note = {
    page: currentPage(),
    viewport: `${innerWidth}x${innerHeight}`,
    comment,
    selectedText: null,
    scope: "element" as const,
    targets: elements.map(describeElement),
  }
  sent.set(id, { note, isMove })
  const marks = [...document.querySelectorAll("[data-ot-src]")].map(sourceOf)
  const files = new Set(marks.map((mark) => mark?.replace(/:\d+:\d+$/, "") ?? ""))
  return { id, files: [...files] }
}

function marked(element: Element): MarkedElement {
  const source = sourceOf(element)
  const same = source ? elementsFrom(source) : []
  return { source, nth: Math.max(0, same.indexOf(element)), count: same.length }
}

export function connectMoves(server: ToolbarServerHelpers): void {
  server.on<ToToolbar["openotate:moved"]>("openotate:moved", ({ id, done }) => {
    const answered = sent.get(id)
    sent.delete(id)
    if (!answered) return
    if (done) {
      if (answered.isMove) rememberMove()
      return
    }
    addNote(answered.note)
    $view.set("notes")
    if (!hasDraft(newNote)) cancelPick()
  })
  server.on("openotate:error", () => sent.clear())
}
