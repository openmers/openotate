import css from "openotate:toolbar-styles"
import { defineToolbarApp } from "astro/toolbar"
import { createRoot } from "react-dom/client"
import { toolbarTag } from "./page/pageElement.ts"
import { startEditing } from "./page/startEditing.ts"
import { startPicking } from "./page/startPicking.ts"
import { stayAboveDialogs } from "./page/stayAboveDialogs.ts"
import { connectChanges } from "./stores/changes.ts"
import { connectClaude } from "./stores/claude.ts"
import { $editing, connectEdits } from "./stores/editing.ts"
import { closeViewer, connectFiles } from "./stores/files.ts"
import { unfreeze } from "./stores/freezing.ts"
import { keepPicked } from "./stores/keepPicked.ts"
import { $language } from "./stores/language.ts"
import { connectNotes } from "./stores/notes.ts"
import { Toolbar } from "./Toolbar.tsx"

const openKey = "openotate:open"

export default defineToolbarApp({
  init(canvas, app, server) {
    const style = document.createElement("style")
    style.textContent = css
    const container = document.createElement("div")
    // Over everything on the page, such as an open dialog, and under the bar of the dev toolbar.
    container.className =
      "dark relative z-[2000000000] scheme-dark font-sans text-sm text-foreground"
    canvas.append(style, container)

    // Shortcuts of the page must not fire while a note is typed. Astro closes the app on Escape.
    canvas.addEventListener("keydown", (event) => {
      if ((event as KeyboardEvent).key !== "Escape") event.stopPropagation()
    })

    // An open dialog of the page closes on a press outside it, and the toolbar is outside.
    for (const type of ["pointerdown", "mousedown", "touchstart", "click"]) {
      canvas.addEventListener(type, (event) => event.stopPropagation())
    }

    const toolbar = document.querySelector<HTMLElement>(toolbarTag)
    if (toolbar) stayAboveDialogs(toolbar)

    connectChanges(server)
    connectClaude(server)
    connectEdits(server)
    connectFiles(server)
    connectNotes(server)
    $language.subscribe((language) => {
      container.lang = language
      container.dir = language === "ar" ? "rtl" : "ltr"
    })
    const root = createRoot(container)
    let open = false
    let stop = () => {}
    const answerPointer = () => {
      stop()
      stop = !open ? () => {} : $editing.get() ? startEditing() : startPicking()
    }
    app.onToggled(({ state }) => {
      // Astro says it again each time the toolbar moves to another place on the page.
      if (state === open) return
      open = state
      answerPointer()
      if (!state) {
        unfreeze()
        closeViewer()
      }
      sessionStorage.setItem(openKey, String(state))
      root.render(state ? <Toolbar /> : null)
    })
    $editing.listen(answerPointer)
    // An agent that edits an `.astro` file reloads the page.
    keepPicked()
    if (sessionStorage.getItem(openKey) === "true") app.toggleState({ state: true })
  },
})
