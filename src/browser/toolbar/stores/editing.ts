import type { ToolbarServerHelpers } from "astro/runtime/client/dev-toolbar/helpers.js"
import { atom } from "nanostores"
import type { TextEdit, TextPlace, ToToolbar } from "../../../shared/protocol.ts"
import { describeElement } from "../page/describeElement.ts"
import { catchUp } from "../page/holdReload.ts"
import { setShownText, shownText } from "../page/openTextEditor.ts"
import { sourceOf } from "../page/source.ts"
import { texts } from "./language.ts"
import { addNote, currentPage, request } from "./notes.ts"
import { sharedAtom } from "./shared.ts"

type Change = { text: Text; edit: TextEdit }

/** Whether a click changes a text instead of leaving a note. */
export const $editing = sharedAtom("editing", false)
/** The last change that could not be written right away. */
export const $unwritten = atom<
  { kind: "choose"; change: Change; places: TextPlace[] } | { kind: "note" | "empty" } | null
>(null)
$editing.listen(() => $unwritten.set(null))

/** Changes sent to the dev server that it did not answer yet. */
const sent = new Map<number, Change>()
let lastId = 0

export function toggleEditing(): void {
  $editing.set(!$editing.get())
}

/** Shows the new text at once and has it written in the code. */
export function changeText(text: Text, after: string): void {
  $unwritten.set(null)
  if (!after) {
    $unwritten.set({ kind: "empty" })
    return
  }
  const source = text.parentElement && sourceOf(text.parentElement)
  send({ text, edit: { id: ++lastId, source, before: shownText(text), after, place: null } })
}

export function choosePlace({ text, edit }: Change, place: string): void {
  $unwritten.set(null)
  send({ text, edit: { ...edit, id: ++lastId, place } })
}

function send(change: Change): void {
  sent.set(change.edit.id, change)
  setShownText(change.text, change.edit.after)
  request("openotate:edit", change.edit)
}

const undo = ({ text, edit }: Change): void => {
  if (shownText(text) === edit.after) setShownText(text, edit.before)
}

export function connectEdits(server: ToolbarServerHelpers): void {
  server.on<ToToolbar["openotate:edited"]>("openotate:edited", ({ id, result }) => {
    const change = sent.get(id)
    sent.delete(id)
    if (!change) return
    if (result.kind === "written") {
      if (sent.size === 0) catchUp()
      return
    }
    undo(change)
    if (result.kind === "choose") {
      $unwritten.set({ ...result, change })
      return
    }
    const element = change.text.parentElement
    if (!element) return
    $unwritten.set({ kind: "note" })
    addNote({
      page: currentPage(),
      viewport: `${innerWidth}x${innerHeight}`,
      comment: texts().changeText(change.edit.before, change.edit.after),
      selectedText: change.edit.before.slice(0, 1000),
      scope: "element",
      targets: [describeElement(element)],
    })
  })
  server.on("openotate:error", () => {
    for (const change of sent.values()) undo(change)
    sent.clear()
  })
}
