import { z } from "zod"

export const statuses = ["pending", "acknowledged", "feedback", "resolved", "dismissed"] as const
export type Status = (typeof statuses)[number]
export type Actor = "agent" | "owner"

export type Box = { x: number; y: number; width: number; height: number }

/** An element of the page, described well enough to find it in the code and on the page again. */
export type Target = {
  tag: string
  /** `file:line:column` from the project root; `null` when nothing marked the element. */
  source: string | null
  /** Source of the nearest marked element around it, when it has no source of its own. */
  inside: string | null
  /** Position among the elements with the same source: a list renders one line many times. */
  nth: number
  selector: string
  text: string
  classes: string
  html: string
  box: Box
}

/** What the toolbar sends when the owner writes a note. */
export type NewNote = {
  page: string
  viewport: string
  comment: string
  targets: Target[]
}

export type Message = { from: Actor; text: string; at: string }

export type Note = NewNote & {
  id: string
  createdAt: string
  status: Status
  /** Whose move it is; `null` while the agent works on it and after it is closed. */
  waitingFor: Actor | null
  thread: Message[]
}

const target: z.ZodType<Target> = z.object({
  tag: z.string(),
  source: z.string().nullable(),
  inside: z.string().nullable(),
  nth: z.int().min(0),
  selector: z.string(),
  text: z.string().max(500),
  classes: z.string().max(5000),
  html: z.string().max(5000),
  box: z.object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() }),
})

const newNoteShape = {
  page: z.string(),
  viewport: z.string(),
  comment: z.string().trim().min(1).max(10_000),
  targets: z.array(target).min(1).max(50),
}

export const newNoteSchema: z.ZodType<NewNote> = z.object(newNoteShape)

export const noteSchema: z.ZodType<Note> = z.object({
  ...newNoteShape,
  id: z.string(),
  createdAt: z.string(),
  status: z.enum(statuses),
  waitingFor: z.enum(["agent", "owner"]).nullable(),
  thread: z.array(z.object({ from: z.enum(["agent", "owner"]), text: z.string(), at: z.string() })),
})
