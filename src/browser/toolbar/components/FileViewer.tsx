import { useStore } from "@nanostores/react"
import { SearchIcon, SquarePenIcon, XIcon } from "lucide-react"
import { useDeferredValue, useState } from "react"
import { $files, $shown, closeViewer } from "../stores/files.ts"
import { useTexts } from "../stores/language.ts"
import { $error, openInEditor } from "../stores/notes.ts"
import { FileIcon, FileRow, FileTree } from "./FileTree.tsx"
import { Button } from "./ui/button.tsx"

/** A window over the page with the code of a file, and the other files of the site beside it. */
export function FileViewer({ file, line }: { file: string; line: number | null }) {
  const t = useTexts()
  const files = useStore($files)
  const shown = useStore($shown)
  const error = useStore($error)
  const [search, setSearch] = useState("")
  const words = useDeferredValue(search).toLowerCase().split(/\s+/)
  const found = files.filter((name) => words.every((word) => name.toLowerCase().includes(word)))
  return (
    <dialog
      ref={(dialog) => {
        if (dialog && !dialog.open) dialog.showModal()
      }}
      aria-label={file}
      onClose={closeViewer}
      onClick={(event) => {
        // The dialog itself is only hit beside its content.
        if (event.target === event.currentTarget) closeViewer()
      }}
      // Closed when the key comes up: Astro closes the toolbar on one that comes up outside.
      onKeyDown={(event) => {
        if (event.key !== "Escape") return
        event.preventDefault()
        event.stopPropagation()
      }}
      onKeyUp={(event) => {
        if (event.key !== "Escape") return
        event.stopPropagation()
        closeViewer()
      }}
      className="pointer-events-auto m-auto h-[min(900px,100vh-48px)] max-h-none w-[min(1300px,100vw-48px)] max-w-none overflow-hidden rounded-lg border bg-background text-foreground shadow-xl backdrop:bg-black/60"
    >
      <div className="grid h-full grid-cols-[minmax(120px,260px)_minmax(0,1fr)]">
        <nav aria-label={t.files} className="flex min-h-0 flex-col border-e">
          <label className="m-2 flex h-8 shrink-0 items-center gap-2 rounded-md border bg-card px-2 focus-within:ring-2 focus-within:ring-ring">
            <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label={t.searchFiles}
              placeholder={t.searchFiles}
              className="w-full min-w-0 bg-transparent outline-none placeholder:text-muted-foreground"
            />
          </label>
          <div className="min-h-0 grow overflow-y-auto overscroll-contain px-1 pb-2">
            {search.trim() ? (
              <ul>
                {found.slice(0, 200).map((name) => (
                  <li key={name}>
                    <FileRow file={name} label={name} chosen={file} />
                  </li>
                ))}
              </ul>
            ) : (
              files.length > 0 && <FileTree files={files} chosen={file} />
            )}
          </div>
        </nav>
        <section className="flex min-h-0 flex-col">
          <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
            <FileIcon file={file} />
            <h2 dir="ltr" className="me-auto truncate font-mono">
              {file}
            </h2>
            {shown?.html && (
              <span className="shrink-0 text-xs text-muted-foreground">{t.lines(shown.lines)}</span>
            )}
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={t.openInEditor(file)}
              title={t.openInEditor(file)}
              onClick={() => openInEditor(line ? `${file}:${line}:1` : file)}
            >
              <SquarePenIcon />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={t.close}
              title={t.close}
              onClick={closeViewer}
            >
              <XIcon />
            </Button>
          </header>
          {error && (
            <p role="alert" className="border-b px-3 py-2 text-destructive">
              {error}
            </p>
          )}
          {shown?.html && <Code key={file} html={shown.html} line={line} />}
          {shown && !shown.html && <p className="p-3 text-muted-foreground">{t.notShown}</p>}
        </section>
      </div>
    </dialog>
  )
}

function Code({ html, line }: { html: string; line: number | null }) {
  return (
    <div
      dir="ltr"
      ref={(code) => {
        const marked = line ? code?.querySelectorAll(".line")[line - 1] : null
        marked?.setAttribute("data-marked", "")
        marked?.scrollIntoView({ block: "center", inline: "start" })
      }}
      className="code min-h-0 grow overflow-auto overscroll-contain py-3 font-mono"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: Shiki escapes the code
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
