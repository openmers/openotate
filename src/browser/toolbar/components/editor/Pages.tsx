import { useStore } from "@nanostores/react"
import { cn } from "cn"
import { ChevronRightIcon, FileIcon, FolderIcon } from "lucide-react"
import { useEffect } from "react"
import { type PageNode, pageTree } from "../../page/pageTree.ts"
import { frameName } from "../../stores/editor.ts"
import { useTexts } from "../../stores/language.ts"
import { $page, request } from "../../stores/notes.ts"
import { $pages } from "../../stores/pages.ts"
import { sharedAtom } from "../../stores/shared.ts"

/** Parts of the tree the owner opened or closed, by path; the others are open around the page shown. */
const $toggled = sharedAtom<Record<string, boolean>>("pages", {})

/** The pages of the site as a tree. */
export function Pages() {
  const pages = useStore($pages)
  useEffect(() => request("openotate:files", {}), [])
  return (
    <div dir="ltr" className="overflow-y-auto overscroll-contain px-2 pb-3">
      <PageList nodes={pageTree(pages)} depth={0} />
    </div>
  )
}

function PageList({ nodes, depth }: { nodes: PageNode[]; depth: number }) {
  return (
    <ul>
      {nodes.map((node) => (
        <Page key={node.path} node={node} depth={depth} />
      ))}
    </ul>
  )
}

const row =
  "flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 rounded px-1 text-start outline-none focus-visible:ring-2 focus-visible:ring-ring"

function Page({ node, depth }: { node: PageNode; depth: number }) {
  const t = useTexts()
  const { path, name, address, inside } = node
  const shown = useStore($page).replace(/\?.*/, "")
  const current = address === shown
  const open = useStore($toggled)[path] ?? `${shown}/`.startsWith(`${path}/`)
  const toggle = () => $toggled.set({ ...$toggled.get(), [path]: !open })
  const hasPages = inside.length > 0
  const Icon = hasPages ? FolderIcon : FileIcon
  const label = (
    <>
      <Icon className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="truncate">{name}</span>
    </>
  )
  return (
    <li>
      <div
        style={{ paddingLeft: depth * 14 }}
        className={cn("flex h-7 items-center rounded-md hover:bg-accent", current && "bg-accent")}
      >
        {hasPages ? (
          <button
            type="button"
            aria-label={`${t.showLayers}: ${path}`}
            aria-expanded={open}
            onClick={toggle}
            className="grid size-6 shrink-0 cursor-pointer place-items-center rounded outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronRightIcon className={cn("size-3.5", open && "rotate-90")} />
          </button>
        ) : (
          <span className="size-6 shrink-0" />
        )}
        {address ? (
          <a
            href={address}
            target={frameName}
            title={address}
            aria-current={current ? "page" : undefined}
            className={cn(row, current && "font-medium")}
          >
            {label}
          </a>
        ) : (
          <button type="button" title={path} tabIndex={-1} onClick={toggle} className={row}>
            {label}
          </button>
        )}
      </div>
      {open && hasPages && <PageList nodes={inside} depth={depth + 1} />}
    </li>
  )
}
