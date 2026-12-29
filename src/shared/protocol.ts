import { z } from "zod"
import type { OwnerAction } from "./actions.ts"
import { type NewNote, type Note, newNoteSchema } from "./note.ts"

/** Where the agent connects, on the Astro dev server. */
export const mcpPath = "/__openotate/mcp"

/** Messages between the toolbar and the dev server, by event name. */
export type ToServer = {
  "openotate:hello": Record<string, never>
  "openotate:add": NewNote
  "openotate:act": { id: string; action: OwnerAction; text?: string | undefined }
  "openotate:remove": { ids: string[] }
  "openotate:open": { source: string }
}
export type ToToolbar = {
  "openotate:notes": { notes: readonly Note[] }
  "openotate:error": { message: string }
}

export const toServerSchemas: { [K in keyof ToServer]: z.ZodType<ToServer[K]> } = {
  "openotate:hello": z.object({}),
  "openotate:add": newNoteSchema,
  "openotate:act": z.object({
    id: z.string(),
    action: z.enum(["reply", "reopen", "resolve"]),
    text: z.string().trim().min(1).max(10_000).optional(),
  }),
  "openotate:remove": z.object({ ids: z.array(z.string()) }),
  "openotate:open": z.object({ source: z.string() }),
}
