import { z } from "zod"
import type { Library } from "../../shared/library.ts"

const indexes: Record<Library, string> = {
  bejamas: "https://ui.bejamas.com/r/index.json",
  shadcn: "https://ui.shadcn.com/r/index.json",
}
const indexSchema = z.array(z.object({ name: z.string(), type: z.string() }))
const known = new Map<Library, string[]>()

/** The components of a library, as its registry lists them now. */
export async function componentNames(library: Library): Promise<string[]> {
  const before = known.get(library)
  if (before) return before
  const response = await fetch(indexes[library], { signal: AbortSignal.timeout(15_000) }).catch(
    () => null,
  )
  if (!response?.ok) throw new Error(`Could not read the components from ${indexes[library]}`)
  const names = indexSchema
    .parse(await response.json())
    .filter(({ type }) => type === "registry:ui" || type === "registry:block")
    .map(({ name }) => name)
  known.set(library, names)
  return names
}
