import path from "node:path"
import { normalizePath } from "vite"
import type { NewNote, Note, Tailwind } from "../../shared/note.ts"
import { readTailwind } from "./readTailwind.ts"
import { findFile } from "./siteFiles.ts"

/** Makes the function that adds to each target what only the site's files can tell. */
export function detailsReader(root: string, srcDir: string, warn: (message: string) => void) {
  const componentFile = (slot: string): string | null => {
    const file = findFile(srcDir, [".tsx", ".jsx"], (text) => text.includes(`data-slot="${slot}"`))
    return file && normalizePath(path.relative(root, file))
  }
  // Tailwind may change this API in any release: a note is worth more than its details.
  const tailwind = async (classes: string): Promise<Tailwind | null> => {
    try {
      return await readTailwind(srcDir, classes.split(/\s+/).filter(Boolean))
    } catch (error) {
      warn(`Could not read the Tailwind theme: ${error}`)
      return null
    }
  }
  return (targets: NewNote["targets"]): Promise<Note["targets"]> =>
    Promise.all(
      targets.map(async (target) => ({
        ...target,
        componentFile: target.component && componentFile(target.component.slot),
        tailwind: await tailwind(target.classes),
      })),
    )
}
