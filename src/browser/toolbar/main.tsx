import css from "openotate:toolbar-styles"
import { defineToolbarApp } from "astro/toolbar"
import { createRoot } from "react-dom/client"
import { startPicking } from "./page/startPicking.ts"
import { unfreeze } from "./stores/freezing.ts"
import { connectNotes } from "./stores/notes.ts"
import { Toolbar } from "./Toolbar.tsx"

export default defineToolbarApp({
  init(canvas, app, server) {
    const style = document.createElement("style")
    style.textContent = css
    const container = document.createElement("div")
    container.className = "dark font-sans text-sm text-foreground"
    canvas.append(style, container)

    // Shortcuts of the page must not fire while a note is typed. Astro closes the app on Escape.
    canvas.addEventListener("keydown", (event) => {
      if ((event as KeyboardEvent).key !== "Escape") event.stopPropagation()
    })

    connectNotes(server)
    const root = createRoot(container)
    let stopPicking = () => {}
    app.onToggled(({ state }) => {
      stopPicking()
      stopPicking = state ? startPicking() : () => {}
      if (!state) unfreeze()
      root.render(state ? <Toolbar /> : null)
    })
  },
})
