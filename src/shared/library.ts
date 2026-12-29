export const libraries = ["bejamas", "shadcn"] as const
/** Where the components of the editor come from. */
export type Library = (typeof libraries)[number]

export const libraryNames: Record<Library, string> = { bejamas: "Bejamas UI", shadcn: "shadcn/ui" }

/** The page about a component, for the owner and the agent. */
export function pageOf(library: Library, name: string): string {
  if (library === "shadcn") return `https://ui.shadcn.com/docs/components/${name}`
  // Its blocks end in a number and have no page of their own.
  return `https://ui.bejamas.com/${/-\d+$/.test(name) ? "blocks" : `components/${name}`}`
}
