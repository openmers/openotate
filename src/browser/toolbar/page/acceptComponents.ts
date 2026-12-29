import { type Library, libraryNames, pageOf } from "../../../shared/library.ts"
import { $drop } from "../stores/drop.ts"
import { texts } from "../stores/language.ts"
import { addNote, currentPage } from "../stores/notes.ts"
import { $view } from "../stores/view.ts"
import { describeElement } from "./describeElement.ts"
import { dropPlace } from "./dropPlace.ts"
import { listen } from "./listen.ts"

const type = "application/x-openotate-component"
export type DraggedComponent = { library: Library; name: string }

export function dragComponent({ dataTransfer }: DragEvent, component: DraggedComponent): void {
  if (!dataTransfer) return
  dataTransfer.effectAllowed = "copy"
  dataTransfer.setData(type, JSON.stringify(component))
}

/** Makes a component dropped on the site a note for the agent, about the place it was dropped. */
export function acceptComponents(): void {
  const on = listen(new AbortController().signal)
  on(["dragenter", "dragover", "drop"], (event) => {
    const { dataTransfer } = event
    if (!dataTransfer?.types.includes(type)) return
    // The site must not take it for something of its own.
    event.preventDefault()
    event.stopPropagation()
    const place = dropPlace(event.clientX, event.clientY)
    dataTransfer.dropEffect = place ? "copy" : "none"
    if (event.type !== "drop") {
      $drop.set(place)
      return
    }
    $drop.set(null)
    if (!place) return
    const { library, name }: DraggedComponent = JSON.parse(dataTransfer.getData(type))
    addNote({
      page: currentPage(),
      viewport: `${innerWidth}x${innerHeight}`,
      comment: `${texts().put[place.where](name, libraryNames[library])}\n${pageOf(library, name)}`,
      selectedText: null,
      scope: "element",
      targets: [describeElement(place.element)],
    })
    $view.set("notes")
  })
  on(["dragleave"], (event) => {
    // Out of the frame, or given up with Escape.
    if (!event.relatedTarget) $drop.set(null)
  })
}
