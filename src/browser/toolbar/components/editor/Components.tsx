import { useStore } from "@nanostores/react"
import { ChevronDownIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { type Library, libraries, libraryNames } from "../../../../shared/library.ts"
import { dragComponent } from "../../page/acceptComponents.ts"
import { useTexts } from "../../stores/language.ts"
import { $components, chooseLibrary, loadComponents } from "../../stores/library.ts"
import { Button } from "../ui/button.tsx"
import { ClaudeOff } from "./ClaudeOff.tsx"
import { groups, type Item, itemOf } from "./palette.ts"

/** The components of a library, to drag to a place in the site. */
export function Components() {
  const t = useTexts()
  const components = useStore($components)
  const [search, setSearch] = useState("")
  useEffect(loadComponents, [])
  if (!components) return <p className="p-3 text-muted-foreground">{t.loading}</p>
  const { library, names } = components
  if (!library) return <LibraryQuestion />
  const items = names.map(itemOf).filter(({ name }) => name.includes(search.trim().toLowerCase()))
  return (
    <>
      <fieldset aria-label={t.library} className="mx-3 mb-2 flex gap-1 rounded-lg bg-card p-1">
        {libraries.map((name) => (
          <Button
            key={name}
            size="xs"
            variant={name === library ? "secondary" : "ghost"}
            aria-pressed={name === library}
            onClick={() => name !== library && chooseLibrary(name)}
            className="flex-1"
          >
            {libraryNames[name]}
          </Button>
        ))}
      </fieldset>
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
      <div className="overflow-y-auto overscroll-contain px-3 pb-3">
        {groups.map((group) => {
          const own = items.filter((item) => item.group === group)
          return (
            own.length > 0 && (
              <details key={group} open className="group border-t py-2">
                <summary className="flex cursor-pointer items-center justify-between py-1 text-xs font-semibold text-muted-foreground">
                  {t.groups[group]}
                  <ChevronDownIcon className="size-3.5 group-open:rotate-180" />
                </summary>
                <ul className="grid grid-cols-2 gap-1.5 pt-1">
                  {own.map((item) => (
                    <Tile key={item.name} item={item} library={library} />
                  ))}
                </ul>
              </details>
            )
          )
        })}
      </div>
    </>
  )
}

function Tile({ item, library }: { item: Item; library: Library }) {
  const { name, title, icon: Icon } = item
  return (
    <li
      draggable
      title={title}
      onDragStart={({ nativeEvent }) => dragComponent(nativeEvent, { library, name })}
      className="flex h-8 cursor-grab items-center gap-2 rounded-md border bg-card px-2 hover:bg-accent active:cursor-grabbing"
    >
      <Icon className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="truncate text-xs font-medium">{title}</span>
    </li>
  )
}

function LibraryQuestion() {
  const t = useTexts()
  return (
    <section aria-label={t.library} className="grid gap-2 p-3">
      <h3 className="font-medium">{t.whichLibrary}</h3>
      {libraries.map((library) => (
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
