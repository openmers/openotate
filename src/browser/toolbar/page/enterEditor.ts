import type { ToolbarServerHelpers } from "astro/runtime/client/dev-toolbar/helpers.js"
import type { FullReloadPayload } from "vite"
import { onSay } from "../stores/editor.ts"
import { connectSite, connectSiteFrame } from "../stores/inspecting.ts"
import { $page, addNote, currentPage } from "../stores/notes.ts"
import { rememberPages } from "../stores/pages.ts"
import { acceptComponents } from "./acceptComponents.ts"
import { describeElement } from "./describeElement.ts"
import { keepScroll } from "./keepScroll.ts"
import { toolbarTag } from "./pageElement.ts"

/** Makes this document only the place of the editor; the site is in the frame of the editor. */
export function becomeEditor(server: ToolbarServerHelpers): void {
  document.documentElement.style.overflow = "hidden"
  connectSiteFrame()
  for (const element of document.body.children) {
    if (element instanceof HTMLElement && element.localName !== toolbarTag) element.inert = true
  }
  // The frame loads itself again when code changes; the editor would only flicker. Vite reloads
  // for a path that ends in `.html` only when that is the open page.
  server.on<FullReloadPayload>("vite:beforeFullReload", (payload) => {
    payload.path = "/openotate-editor.html"
  })
  // Astro closes its apps on Escape.
  addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && event.target === document.body) event.stopPropagation()
    },
    { capture: true },
  )
}

/** Makes this document the site in the frame of the editor. */
export function becomeSite(): void {
  const bar = document.createElement("style")
  bar.textContent = "#dev-toolbar-root { display: none }"
  document.querySelector(toolbarTag)?.shadowRoot?.append(bar)
  keepScroll()
  acceptComponents()
  connectSite()
  rememberPages()
  document.addEventListener("astro:page-load", rememberPages)
  // So the address bar, a reload and the notes of the editor are about the page that is shown.
  $page.subscribe((page) => parent.history.replaceState(parent.history.state, "", page))
  onSay(({ comment, element }) =>
    addNote({
      page: currentPage(),
      viewport: `${innerWidth}x${innerHeight}`,
      comment,
      selectedText: null,
      scope: "element",
      targets: [describeElement(element ?? document.querySelector("main") ?? document.body)],
    }),
  )
}
