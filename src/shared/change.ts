import { z } from "zod"

const hunkSchema = z.object({
  before: z.string(),
  after: z.string(),
  /** What is around it in the changed file, to find it again and to show it. */
  left: z.string(),
  right: z.string(),
})
/** One changed piece of a file. */
export type Hunk = z.infer<typeof hunkSchema>

const fileChangeSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("changed"), file: z.string(), hunks: z.array(hunkSchema) }),
  z.object({ kind: z.enum(["created", "deleted"]), file: z.string(), code: z.string() }),
])
export type FileChange = z.infer<typeof fileChangeSchema>

export const changeSchema = z.object({
  id: z.string(),
  at: z.string(),
  by: z.enum(["owner", "agent"]),
  /** The comment of the note it was made for. */
  note: z.string().nullable(),
  files: z.array(fileChangeSchema),
  /** `blocked`: the owner wanted it undone, but the same code changed again after it. */
  state: z.enum(["made", "undone", "blocked"]),
})
/** What the owner or the agent changed in the code in one go. */
export type Change = z.infer<typeof changeSchema>
