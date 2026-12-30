import type { EditorPanel, EditorSite } from "openotate"
import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"

function Templates({ site }: { site: EditorSite }) {
  const [page, setPage] = useState("")
  useEffect(() => site.onPage(setPage), [site])
  return (
    <button
      type="button"
      onClick={() => site.addNote("Use the invoice template", site.document()?.querySelector("h1"))}
    >
      Invoice for {page}
    </button>
  )
}

const panel: EditorPanel = (place, site) => {
  const root = createRoot(place)
  root.render(<Templates site={site} />)
  return () => root.unmount()
}
export default panel
