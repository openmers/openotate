import path from "node:path"
import { normalizePath } from "vite"
import type { Component, NewNote, Note, Tailwind } from "../../shared/note.ts"
import { readProps } from "./readProps.ts"
import { readTailwind } from "./readTailwind.ts"
import { findFile } from "./siteFiles.ts"

/** Makes the function that adds to each target what only the site's files can tell. */
export function detailsReader(root: string, srcDir: string, warn: (message: string) => void) {
  const componentFile = (slot: string): string | null => {
    const file = findFile(srcDir, [".tsx", ".jsx"], (text) => text.includes(`data-slot="${slot}"`))
    return file && normalizePath(path.relative(root, file))
  }
  // Newer shadcn components do not write their variant and size on the page.
  const component = ({ slot, variant, size }: Component, source: string | null): Component => {
    const props = source && !(variant && size) ? readProps(root, source) : {}
    return { slot, variant: variant ?? props.variant ?? null, size: size ?? props.size ?? null }
  }
  // Tailwind may change this API in any release: a note is worth more than its details.
  const tailwind = async (
    classes: string,
    variables: Record<string, string>,
  ): Promise<Tailwind | null> => {
    try {
      return await readTailwind(srcDir, classes.split(/\s+/).filter(Boolean), variables)
    } catch (error) {
      warn(`Could not read the Tailwind theme: ${error}`)
      return null
    }
  }
  return (targets: NewNote["targets"]): Promise<Note["targets"]> =>
    Promise.all(
      targets.map(async ({ variables, ...target }) => ({
        ...target,
        component: target.component && component(target.component, target.source),
        componentFile: target.component && componentFile(target.component.slot),
        tailwind: await tailwind(target.classes, variables),
        gone: false,
      })),
    )
}
