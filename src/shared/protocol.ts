import { z } from "zod"
import type { OwnerAction } from "./actions.ts"
import type { Change } from "./change.ts"
import { type Library, libraries } from "./library.ts"
import { type NewNote, type Note, newNoteSchema } from "./note.ts"
import {
  type ElementCode,
  type ElementEdit,
  elementEditSchema,
  type Theme,
  type VariableEdit,
  variableEditSchema,
} from "./style.ts"

/** Where the agent connects, on the Astro dev server. */
export const mcpPath = "/__openotate/mcp"

const textEditSchema = z.object({
  /** Comes back with the result. */
  id: z.number(),
  /** The mark of the element the text is directly in. */
  source: z.string().nullable(),
  before: z.string().min(1).max(10_000),
  after: z.string().trim().min(1).max(10_000),
  /** The owner's choice, when the text is written in more than one place. */
  place: z.string().nullable(),
})
/** A text the owner changed on the page, to be changed in the code. */
export type TextEdit = z.infer<typeof textEditSchema>

/** `code` is the line of the place. */
export type TextPlace = { place: string; code: string }
export type EditResult =
  | { kind: "written" }
  | { kind: "choose"; places: TextPlace[] }
  /** The code does not have the text as it is on the page. */
  | { kind: "unknown" }

/** Whether Claude Code starts on its own for new notes, and how that goes. */
export type ClaudeState = {
  on: boolean
  working: boolean
  error: string | null
  /** Whether what an agent asks to install is installed without asking the owner. */
  installs: boolean
}

/** A file of the site to look at; `html` is `null` when it is not text or too large. */
export type ShownFile = { file: string; html: string | null; lines: number }

/** Messages between the toolbar and the dev server, by event name. */
export type ToServer = {
  "openotate:hello": Record<string, never>
  "openotate:add": NewNote
  "openotate:act": { id: string; action: OwnerAction; text?: string | undefined }
  "openotate:remove": { ids: string[] }
  "openotate:open": { source: string }
  "openotate:edit": TextEdit
  "openotate:claude": { on: boolean }
  "openotate:installs": { on: boolean }
  "openotate:install": { id: string; yes: boolean }
  "openotate:undo": { id: string }
  "openotate:files": Record<string, never>
  "openotate:show": { file: string }
  /** `null` asks for the library the site is set up with. */
  "openotate:components": { library: Library | null }
  "openotate:theme": Record<string, never>
  "openotate:inspect": { source: string; slot: string | null }
  "openotate:change": ElementEdit
  "openotate:setVariable": VariableEdit
}
export type ToToolbar = {
  "openotate:notes": { notes: readonly Note[] }
  "openotate:error": { message: string }
  "openotate:edited": { id: number; result: EditResult }
  "openotate:claude": ClaudeState
  "openotate:changes": { changes: readonly Change[] }
  "openotate:files": { files: string[] }
  "openotate:shown": ShownFile
  "openotate:components": { library: Library | null; names: string[] }
  "openotate:theme": { theme: Theme | null }
  "openotate:inspected": ElementCode
  /** `written` is `false` when the change needs an agent. */
  "openotate:changed": { id: string; written: boolean }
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
  "openotate:edit": textEditSchema,
  "openotate:claude": z.object({ on: z.boolean() }),
  "openotate:installs": z.object({ on: z.boolean() }),
  "openotate:install": z.object({ id: z.string(), yes: z.boolean() }),
  "openotate:undo": z.object({ id: z.string() }),
  "openotate:files": z.object({}),
  "openotate:show": z.object({ file: z.string() }),
  "openotate:components": z.object({ library: z.enum(libraries).nullable() }),
  "openotate:theme": z.object({}),
  "openotate:inspect": z.object({ source: z.string(), slot: z.string().nullable() }),
  "openotate:change": elementEditSchema,
  "openotate:setVariable": variableEditSchema,
}
