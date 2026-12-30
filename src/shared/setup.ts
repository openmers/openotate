import type { Library } from "./library.ts"

export const sideParts = [
  "components",
  "layers",
  "notes",
  "pages",
  "theme",
  "changes",
  "settings",
] as const
export const topBarParts = ["page", "clicks", "sizes"] as const
export const clicks = ["note", "text", "try"] as const
export type SidePart = (typeof sideParts)[number]
export type TopBarPart = (typeof topBarParts)[number]
/** What a click in the site does: leave a note, change a text, or what the site itself does. */
export type Click = (typeof clicks)[number]

/** A component of a package, for the agent to add. */
export type PackageComponent = {
  name: string
  /** The package it is imported from. */
  from: string
  /** A page that shows how to use it; the agent reads it. */
  page?: string | undefined
  /** What else the agent has to know. */
  help?: string | undefined
}
/** Components of your own under one title: files of the site or parts of a package. */
export type ComponentGroup = {
  title: string
  /** Such as `src/emails/**`. An editor that does not name these files does not show them. */
  files?: string | undefined
  items?: PackageComponent[] | undefined
}
/** `site` stands for the components in `src/components`. */
export type ComponentSource = Library | "site" | ComponentGroup

/** What an editor has. What is left out is as in the editor for all pages, or as usual. */
export type EditorOptions = {
  /** One library as the first choice, or a list of all that can be dragged, in that order. */
  components?: Library | ComponentSource[] | undefined
  /** The parts beside the site, in this order: those of Openotate and the names of your `panels`. */
  side?: string[] | undefined
  /** The parts above the site, or `false` for no bar. */
  topBar?: false | TopBarPart[] | undefined
  /** What a click can do. The first one counts when the bar has no `clicks` to choose with. */
  clicks?: Click[] | undefined
}

/** A part of your own beside the site. */
export type PanelOptions = {
  name: string
  /** The code of an `<svg>`. */
  icon?: string | undefined
  /** A file such as `./src/editor/templates.ts` or a module of a package, with an `EditorPanel`. */
  entrypoint: string
}

export type Options = EditorOptions & {
  panels?: PanelOptions[] | undefined
  /** Other editors for some pages. The first one that fits a page is used. */
  editors?: (EditorOptions & { name: string; pages: string | string[] })[] | undefined
}

/** What the site and the pages of the editor are, for a panel of your own. */
export type EditorSite = {
  /** The page that is open in the editor; `null` until it is there. */
  document: () => Document | null
  /** Calls `listener` with the address now and after every change. */
  onPage: (listener: (page: string) => void) => () => void
  /** Leaves a note for the agent, about an element of the page or the whole page. */
  addNote: (comment: string, element?: Element | null) => void
}
/** Fills `place`, and gives a function that cleans up when the owner goes to another part. */
// biome-ignore lint/suspicious/noConfusingVoidType: a panel with nothing to clean up returns nothing
export type EditorPanel = (place: HTMLElement, site: EditorSite) => void | (() => void)

/** An editor with nothing left out. */
export type EditorSetup = {
  /** `null` for the one that is there for all pages. */
  name: string | null
  pages: string[]
  sources: ComponentSource[]
  /** The library until the owner chooses another; `null` asks. */
  library: Library | null
  side: string[]
  topBar: TopBarPart[] | null
  clicks: Click[]
}
export type Setup = {
  /** The last one is for all pages. */
  editors: EditorSetup[]
  panels: { name: string; icon: string | null; address: string }[]
}

/** Whether `*` in a part of a path and `**` for any number of parts make `pattern` the `path`. */
export function matches(pattern: string, path: string): boolean {
  const code = pattern
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\/\*\*$|\*\*\/|\*\*|\*/g, (stars) =>
      stars === "/**" ? "(/.*)?" : stars === "**/" ? "(.*/)?" : stars === "**" ? ".*" : "[^/]*",
    )
  return new RegExp(`^${code}$`).test(path)
}

/** The editor for a page, with or without a slash at its end. */
export function editorFor({ editors }: Setup, page: string): EditorSetup | undefined {
  const path = page.replace(/[?#].*/, "").replace(/(.)\/$/, "$1")
  return editors.find(({ name, pages }) => !name || pages.some((one) => matches(one, path)))
}
