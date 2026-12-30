import { useEffect, useRef } from "react"
import type { EditorPanel, EditorSite } from "../../../../shared/setup.ts"
import { $frame, sayInSite } from "../../stores/editor.ts"
import { $error, $page } from "../../stores/notes.ts"

const site: EditorSite = {
  document: () => $frame.get()?.contentDocument ?? null,
  onPage: (listener) => $page.subscribe((page) => listener(page)),
  addNote: sayInSite,
}

/** A part of the editor that the site brings itself. */
export function OwnPanel({ address }: { address: string }) {
  const place = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const inside = document.createElement("div")
    place.current?.append(inside)
    let left = false
    let cleanUp: ReturnType<EditorPanel>
    const open = async () => {
      letReactIn()
      const { default: panel }: { default: EditorPanel } = await import(/* @vite-ignore */ address)
      if (!left) cleanUp = panel(inside, site)
    }
    open().catch((error) => $error.set(`${address}: ${error}`))
    return () => {
      left = true
      inside.remove()
      // A panel in React must not unmount while this one still renders.
      setTimeout(() => cleanUp?.())
    }
  }, [address])
  return <div ref={place} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3" />
}

/** React's Vite plugin has every `.tsx` file ask for these, and adds them only to pages with an island. */
function letReactIn(): void {
  const page = window as { $RefreshReg$?: unknown; $RefreshSig$?: unknown }
  page.$RefreshReg$ ??= () => {}
  page.$RefreshSig$ ??= () => (type: unknown) => type
}
