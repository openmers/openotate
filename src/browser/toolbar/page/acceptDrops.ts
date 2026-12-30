import { type Library, libraryNames, pageOf } from "../../../shared/library.ts"
import type { PackageComponent } from "../../../shared/setup.ts"
import { $drop } from "../stores/drop.ts"
import { role } from "../stores/editor.ts"
import { texts } from "../stores/language.ts"
import { $moving, move } from "../stores/moving.ts"
import { addNote, currentPage } from "../stores/notes.ts"
import { $picked } from "../stores/picking.ts"
import { $view } from "../stores/view.ts"
import { describeElement } from "./describeElement.ts"
import { type DropPlace, dropPlace } from "./dropPlace.ts"
import { listen } from "./listen.ts"
import { isToolbar } from "./pageElement.ts"

const componentType = "application/x-openotate-component"
const elementType = "application/x-openotate-element"
/** Of a library, of the site itself, or of a package the site's config names. */
export type DraggedComponent =
  { library: Library; name: string } | { file: string } | PackageComponent

export function dragComponent(event: DragEvent, component: DraggedComponent): void {
  const { dataTransfer } = event
  if (!dataTransfer) return
  dragAlone(event)
  dataTransfer.effectAllowed = "copy"
  dataTransfer.setData(componentType, JSON.stringify(component))
}

/**
 * Shows only the dragged part of the toolbar under the pointer. The browser's own picture can have
 * what is around it as well, so this gives it a copy that stands alone.
 */
export function dragAlone({ target, dataTransfer, offsetX, offsetY }: DragEvent): void {
  if (!(target instanceof HTMLElement)) return
  const copy = target.cloneNode(true) as HTMLElement
  const { width, height } = target.getBoundingClientRect()
  Object.assign(copy.style, {
    position: "fixed",
    top: "-1000px",
    left: "0",
    width: `${width}px`,
    height: `${height}px`,
  })
  target.parentElement?.append(copy)
  dataTransfer?.setDragImage(copy, offsetX, offsetY)
  // The browser takes the picture right after this event.
  setTimeout(() => copy.remove())
}

export function dragElement({ dataTransfer }: DragEvent, element: Element): void {
  if (!dataTransfer) return
  // A link or an image would bring its address along.
  dataTransfer.clearData()
  dataTransfer.effectAllowed = "move"
  dataTransfer.setData(elementType, "")
  // Chrome ends the drag when the page changes while it starts.
  setTimeout(() => $moving.set(element))
}

/** Takes what is dropped on the site: a component to add, or an element of the site to move. */
export function acceptDrops(): void {
  const on = listen(new AbortController().signal)
  on(["dragenter", "dragover", "drop"], (event) => {
    const { dataTransfer } = event
    const moved = dataTransfer?.types.includes(elementType) ? $moving.get() : null
    const isComponent = role === "site" && dataTransfer?.types.includes(componentType)
    if (!dataTransfer || !(moved || isComponent)) return
    // The site must not take it for something of its own.
    event.preventDefault()
    event.stopPropagation()
    const place =
      moved && isToolbar(event.target)
        ? null
        : dropPlace(event.clientX, event.clientY, moved ?? undefined)
    dataTransfer.dropEffect = !place ? "none" : moved ? "move" : "copy"
    if (event.type !== "drop") {
      $drop.set(place)
      return
    }
    $drop.set(null)
    if (!place) return
    if (moved) move(moved, place.where, place.element)
    else addComponent(JSON.parse(dataTransfer.getData(componentType)), place)
  })
  on(["dragleave"], (event) => {
    // Out of the frame, or given up with Escape.
    if (!event.relatedTarget) $drop.set(null)
  })

  // The chosen element can be dragged itself, not only by its handle.
  let held: HTMLElement | null = null
  const letGo = () => {
    held?.removeAttribute("draggable")
    held = null
  }
  const chosen = (target: EventTarget | null) => {
    const [element, other] = $picked.get()
    return element && !other && target instanceof Node && element.contains(target) ? element : null
  }
  on(["pointerdown"], (event) => {
    letGo()
    const element = chosen(event.target)
    if (!(element instanceof HTMLElement) || element.hasAttribute("draggable")) return
    held = element
    element.draggable = true
  })
  on(["pointerup"], letGo)
  on(["dragstart"], (event) => {
    const element = chosen(event.target)
    if (!element) return
    event.stopPropagation()
    dragElement(event, element)
  })
  on(["dragend"], () => {
    letGo()
    $moving.set(null)
    $drop.set(null)
  })
}

function addComponent(component: DraggedComponent, { element, where }: DropPlace): void {
  const comment = commentFor(component, where)
  addNote({
    page: currentPage(),
    viewport: `${innerWidth}x${innerHeight}`,
    comment,
    selectedText: null,
    scope: "element",
    targets: [describeElement(element)],
  })
  $view.set("notes")
}

function commentFor(component: DraggedComponent, where: DropPlace["where"]): string {
  const { put, putOwn } = texts()
  if ("file" in component) return putOwn[where](component.file)
  const { name } = component
  if ("library" in component) {
    const { library } = component
    return `${put[where](name, libraryNames[library])}\n${pageOf(library, name)}`
  }
  const { from, page, help } = component
  return [put[where](name, from), page, help].filter(Boolean).join("\n")
}
