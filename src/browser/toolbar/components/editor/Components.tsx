import { useStore } from "@nanostores/react"
import { ChevronDownIcon, ComponentIcon, type LucideIcon, PackageIcon } from "lucide-react"
import { type ReactNode, useEffect, useState } from "react"
import { type Library, libraries, libraryNames } from "../../../../shared/library.ts"
import { type ComponentSource, matches, type Setup } from "../../../../shared/setup.ts"
import { type DraggedComponent, dragComponent } from "../../page/acceptDrops.ts"
import { $changes } from "../../stores/changes.ts"
import { $files } from "../../stores/files.ts"
import { useTexts } from "../../stores/language.ts"
import { $components, $library, chooseLibrary, loadComponents } from "../../stores/library.ts"
import { request } from "../../stores/notes.ts"
import { $editor, $setup } from "../../stores/setup.ts"
import { Button } from "../ui/button.tsx"
import { ClaudeOff } from "./ClaudeOff.tsx"
import {
  componentsIn,
  groups,
  type Item,
  isInstalled,
  itemOf,
  type OwnComponent,
  ownComponents,
} from "./palette.ts"

/** What can be dragged to a place in the site: of the site itself, a library and the site's config. */
export function Components() {
  const t = useTexts()
  const editor = useStore($editor)
  const setup = useStore($setup)
  const library = useStore($library)
  const names = useStore($components)
  const files = useStore($files)
  const changes = useStore($changes)
  const [search, setSearch] = useState("")
  useEffect(() => loadComponents(library), [library])
  // An install is one of the changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: asks again after each change
  useEffect(() => request("openotate:files", {}), [changes])
  if (!editor) return null
  const { sources } = editor
  const offered = libraries.filter((name) => sources.includes(name))
  if (offered.length > 0 && !library) return <LibraryQuestion offered={offered} />

  const isFound = ({ name }: { name: string }) =>
    name.toLowerCase().includes(search.trim().toLowerCase())
  const ownTile = ({ name, file }: OwnComponent) => (
    <Tile key={file} title={name} hint={file} icon={ComponentIcon} component={{ file }} />
  )
  const groupOf = (source: ComponentSource) => {
    if (source === "site") {
      const own = ownComponents(files).filter(({ file }) => !setup || !isNamed(setup, file))
      return (
        <Group key={source} title={t.ownComponents}>
          {own.filter(isFound).map(ownTile)}
        </Group>
      )
    }
    if (typeof source === "object") {
      const { title, files: pattern, items = [] } = source
      return (
        <Group key={title} title={title}>
          {[
            ...(pattern ? componentsIn(pattern, files) : []).filter(isFound).map(ownTile),
            ...items
              .filter(isFound)
              .map((item) => (
                <Tile
                  key={`${item.from} ${item.name}`}
                  title={item.name}
                  hint={`${item.name}, ${item.from}`}
                  icon={PackageIcon}
                  component={item}
                />
              )),
          ]}
        </Group>
      )
    }
    if (source !== library) return null
    const known = names[library]
    if (!known) {
      return (
        <p key={source} className="py-2 text-muted-foreground">
          {t.loading}
        </p>
      )
    }
    return (
      <LibraryGroups
        key={source}
        library={library}
        items={known.filter((name) => isFound({ name }))}
      />
    )
  }
  return (
    <>
      {library && offered.length > 1 && (
        <fieldset aria-label={t.library} className="mx-3 mb-2 flex gap-1 rounded-lg bg-card p-1">
          {offered.map((name) => (
            <Button
              key={name}
              size="xs"
              variant={name === library ? "secondary" : "ghost"}
              aria-pressed={name === library}
              onClick={() => chooseLibrary(name)}
              className="flex-1"
            >
              {libraryNames[name]}
            </Button>
          ))}
        </fieldset>
      )}
      <input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        aria-label={t.searchComponents}
        placeholder={t.searchComponents}
        className="mx-3 mb-2 h-8 shrink-0 rounded-md border bg-transparent px-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <p className="px-3 pb-2 text-xs text-muted-foreground">{t.dragHelp}</p>
      <ClaudeOff />
      <div className="overflow-y-auto overscroll-contain px-3 pb-3">{sources.map(groupOf)}</div>
    </>
  )
}

/** Whether a group of any editor has the file; it is then only in the editors that name it. */
const isNamed = ({ editors }: Setup, file: string) =>
  editors.some(({ sources }) =>
    sources.some(
      (source) => typeof source === "object" && source.files && matches(source.files, file),
    ),
  )

function LibraryGroups({ library, items: names }: { library: Library; items: string[] }) {
  const t = useTexts()
  const files = useStore($files)
  const items = names.map(itemOf)
  const has = ({ name }: Item) => isInstalled(library, name, files)
  const tile = ({ name, title, icon }: Item) => (
    <Tile key={name} title={title} hint={title} icon={icon} component={{ library, name }} />
  )
  return (
    <>
      <Group title={t.installed}>{items.filter(has).map(tile)}</Group>
      {groups.map((group) => (
        <Group key={group} title={t.groups[group]}>
          {items.filter((item) => item.group === group && !has(item)).map(tile)}
        </Group>
      ))}
    </>
  )
}

function Group({ title, children }: { title: string; children: ReactNode[] }) {
  if (children.length === 0) return null
  return (
    <details open className="group border-t py-2">
      <summary className="flex cursor-pointer items-center justify-between py-1 text-xs font-semibold text-muted-foreground">
        {title}
        <ChevronDownIcon className="size-3.5 group-open:rotate-180" />
      </summary>
      <ul className="grid grid-cols-2 gap-1.5 pt-1">{children}</ul>
    </details>
  )
}

type TileProps = { title: string; hint: string; icon: LucideIcon; component: DraggedComponent }

function Tile({ title, hint, icon: Icon, component }: TileProps) {
  return (
    <li
      draggable
      title={hint}
      onDragStart={({ nativeEvent }) => dragComponent(nativeEvent, component)}
      className="flex h-8 cursor-grab select-none items-center gap-2 rounded-md border bg-card px-2 hover:bg-accent active:cursor-grabbing"
    >
      <Icon className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="truncate text-xs font-medium">{title}</span>
    </li>
  )
}

function LibraryQuestion({ offered }: { offered: Library[] }) {
  const t = useTexts()
  return (
    <section aria-label={t.library} className="grid gap-2 p-3">
      <h3 className="font-medium">{t.whichLibrary}</h3>
      {offered.map((library) => (
        <button
          key={library}
          type="button"
          onClick={() => chooseLibrary(library)}
          className="grid cursor-pointer gap-1 rounded-md border bg-card p-3 text-start outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
        >
          <b>{libraryNames[library]}</b>
          <span className="text-xs text-muted-foreground">{t.libraryHelp[library]}</span>
        </button>
      ))}
      <p className="text-xs text-muted-foreground">{t.libraryLater}</p>
    </section>
  )
}
