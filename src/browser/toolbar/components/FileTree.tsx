import { cn } from "cn"
import {
  BracesIcon,
  ChevronRightIcon,
  FileCodeIcon,
  FileCogIcon,
  FileImageIcon,
  FileTextIcon,
  FolderIcon,
  FolderOpenIcon,
} from "lucide-react"
import { viewFile } from "../stores/files.ts"

type Props = { files: readonly string[]; chosen: string }

/** The files of a folder, which are the ones whose name starts with `folder`. */
export function FileTree({ files, chosen, folder = "" }: Props & { folder?: string }) {
  const names = files.map((file) => file.slice(folder.length))
  const folders = [
    ...new Set(names.filter((name) => name.includes("/")).map((name) => name.split("/")[0] ?? "")),
  ].sort()
  const own = names.filter((name) => !name.includes("/")).sort()
  return (
    <ul className={cn(folder && "ps-3.5")}>
      {folders.map((name) => {
        const path = `${folder}${name}/`
        return (
          <li key={name}>
            <details open={chosen.startsWith(path)} className="group/folder">
              <summary className={cn(row, "list-none")}>
                <ChevronRightIcon className="size-3.5 shrink-0 [details[open]>summary>&]:rotate-90" />
                <FolderIcon className="size-4 shrink-0 text-pending [details[open]>summary>&]:hidden" />
                <FolderOpenIcon className="hidden size-4 shrink-0 text-pending [details[open]>summary>&]:block" />
                <span className="truncate">{name}</span>
              </summary>
              <FileTree
                files={files.filter((file) => file.startsWith(path))}
                chosen={chosen}
                folder={path}
              />
            </details>
          </li>
        )
      })}
      {own.map((name) => (
        <li key={name}>
          <FileRow file={folder + name} label={name} chosen={chosen} />
        </li>
      ))}
    </ul>
  )
}

const row =
  "flex h-7 w-full cursor-pointer items-center gap-1.5 rounded-md px-1.5 text-start outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"

export function FileRow({ file, label, chosen }: { file: string; label: string; chosen: string }) {
  const current = file === chosen
  return (
    <button
      type="button"
      title={file}
      aria-current={current || undefined}
      ref={(button) => {
        if (current) button?.scrollIntoView({ block: "nearest" })
      }}
      onClick={() => viewFile(file)}
      className={cn(row, "ps-6.5", current && "bg-accent text-pick")}
    >
      <FileIcon file={file} />
      <span className="truncate">{label}</span>
    </button>
  )
}

export function FileIcon({ file }: { file: string }) {
  const kind = kinds.find(({ names }) => names.test(file))
  const { Icon, color } = kind ?? { Icon: FileCogIcon, color: "text-dismissed" }
  return <Icon className={cn("size-4 shrink-0", color)} />
}

const kinds = [
  { names: /\.(astro|html)$/, Icon: FileCodeIcon, color: "text-orange-400" },
  { names: /\.[cm]?tsx?$/, Icon: FileCodeIcon, color: "text-sky-400" },
  { names: /\.[cm]?jsx?$/, Icon: FileCodeIcon, color: "text-yellow-400" },
  { names: /\.(css|scss)$/, Icon: FileCodeIcon, color: "text-pink-400" },
  { names: /\.jsonc?$/, Icon: BracesIcon, color: "text-orange-300" },
  { names: /\.(mdx?|txt)$/, Icon: FileTextIcon, color: "text-foreground" },
  { names: /\.(png|jpe?g|webp|avif|gif|svg|ico)$/, Icon: FileImageIcon, color: "text-emerald-400" },
]
