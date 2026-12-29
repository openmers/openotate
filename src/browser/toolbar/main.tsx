import css from "openotate:toolbar-styles"
import { defineToolbarApp } from "astro/toolbar"
import { createRoot } from "react-dom/client"
import { startPicking } from "./page/startPicking.ts"
import { unfreeze } from "./stores/freezing.ts"
import { keepPicked } from "./stores/keepPicked.ts"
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

    connectNotes(server)
    const root = createRoot(container)
    let stopPicking = () => {}
    app.onToggled(({ state }) => {
      stopPicking()
      stopPicking = state ? startPicking() : () => {}
      if (!state) unfreeze()
      sessionStorage.setItem(openKey, String(state))
      root.render(state ? <Toolbar /> : null)
    })
    // An agent that edits an `.astro` file reloads the page.
    keepPicked()
    if (sessionStorage.getItem(openKey) === "true") app.toggleState({ state: true })
  },
})
