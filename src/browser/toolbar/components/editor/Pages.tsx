import { useStore } from "@nanostores/react"
import { cn } from "cn"
import { FileIcon } from "lucide-react"
import { useEffect } from "react"
import { frameName } from "../../stores/editor.ts"
import { $page, request } from "../../stores/notes.ts"
import { $pages } from "../../stores/pages.ts"

export function Pages() {
  const pages = useStore($pages)
  const page = useStore($page)
  useEffect(() => request("openotate:files", {}), [])
  return (
    <ul dir="ltr" className="overflow-y-auto overscroll-contain px-2">
      {pages.map((address) => {
        const current = address === page.replace(/\?.*/, "")
        return (
          <li key={address}>
            <a
              href={address}
              target={frameName}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-md px-2 py-1.5 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                current && "bg-accent font-medium",
              )}
            >
              <FileIcon className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate">{address}</span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}
