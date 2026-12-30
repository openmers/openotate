import css from "openotate:toolbar-styles"
import { defineToolbarApp } from "astro/toolbar"
import { createRoot } from "react-dom/client"
import { acceptDrops } from "./page/acceptDrops.ts"
import { becomeEditor, becomeSite } from "./page/enterEditor.ts"
import { connectReloads } from "./page/holdReload.ts"
import { toolbarTag } from "./page/pageElement.ts"
import { startEditing } from "./page/startEditing.ts"
import { startPicking } from "./page/startPicking.ts"
import { stayAboveDialogs } from "./page/stayAboveDialogs.ts"
import { connectChanges } from "./stores/changes.ts"
import { connectClaude } from "./stores/claude.ts"
import { $editing, connectEdits } from "./stores/editing.ts"
import { $trying, role } from "./stores/editor.ts"
import { closeViewer, connectFiles } from "./stores/files.ts"
import { unfreeze } from "./stores/freezing.ts"
import { keepPicked } from "./stores/keepPicked.ts"
import { $language } from "./stores/language.ts"
import { connectLibrary } from "./stores/library.ts"
import { connectMoves } from "./stores/moving.ts"
import { connectNotes } from "./stores/notes.ts"
import { connectSetup } from "./stores/setup.ts"
import { connectTheme } from "./stores/theme.ts"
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
      if ((event as KeyboardEvent).key !== "Escape" || role === "editor") event.stopPropagation()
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
    connectLibrary(server)
    connectMoves(server)
    // Before the notes, which say hello to the dev server.
    connectSetup(server)
    connectNotes(server)
    connectReloads(server)
    connectTheme(server)
    if (role === "site") becomeSite()
    $language.subscribe((language) => {
      container.lang = language
      container.dir = language === "ar" ? "rtl" : "ltr"
    })
    const root = createRoot(container)
    let open = false
    let stop = () => {}
    const answerPointer = () => {
      stop()
      const answers = open && role !== "editor" && !(role === "site" && $trying.get())
      stop = !answers ? () => {} : $editing.get() ? startEditing() : startPicking()
    }
    app.onToggled(({ state }) => {
      // Astro says it again each time the toolbar moves to another place on the page.
      if (state === open) return
      if (role === "site" && !state) {
        // Astro closes its apps on Escape, but in the editor there is no button to open it again.
        queueMicrotask(() => app.toggleState({ state: true }))
        return
      }
      open = state
      answerPointer()
      if (!state) {
        unfreeze()
        closeViewer()
      }
      sessionStorage.setItem(openKey, String(state))
      if (role === "editor") {
        if (state) becomeEditor(server)
        // This document is not up to date with the site: the frame was.
        else location.reload()
      }
      root.render(state ? <Toolbar /> : null)
    })
    $editing.listen(answerPointer)
    $trying.listen(answerPointer)
    // An agent that edits an `.astro` file reloads the page.
    if (role !== "editor") {
      keepPicked()
      acceptDrops()
    }
    if (role === "site" || sessionStorage.getItem(openKey) === "true")
      app.toggleState({ state: true })
  },
})
