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
  component: Component | null
  /** The island the element is in; React outside an island is plain HTML in the browser. */
  island: { component: string; directive: string } | null
}

/**
 * A shadcn component. `variant` and `size` come from its `data-` attributes or, where it has none, from
 * the code that uses it; `null` when that code leaves them out.
 */
export type Component = { slot: string; variant: string | null; size: string | null }

/** What the toolbar sends when the owner writes a note. */
export type NewNote = {
  page: string
  viewport: string
  comment: string
  /** The text the owner had selected. */
  selectedText: string | null
  /** Whether to change only these elements or the component they are made with. */
  scope: "element" | "component"
  targets: (Target & {
    /** The CSS variables in the rules of the element, with their values on the page. */
    variables: Record<string, string>
  })[]
}

/** What the dev server adds to a target: it can read the site's files. */
export type Details = {
  /** The file that defines the shadcn component. */
  componentFile: string | null
  tailwind: Tailwind | null
  /** Whether the element was taken out of the code; its source is then the last place it had. */
  gone: boolean
}

export type Tailwind = {
  /** The CSS of the element's classes. */
  css: string
  /** The theme variables that CSS uses, with their values. */
  tokens: Record<string, string>
  /** Classes the theme has a better name for, such as `p-4` for `p-[16px]`. */
  better: Record<string, string>
}

export type Message = { from: Actor; text: string; at: string }

/** Something an agent asked to install for a note. */
export type Install = {
  command: string[]
  state: "asked" | "running" | "done" | "failed" | "refused"
  /** What the command said, and which files were kept as they were. */
  output: string
}

export type Note = Omit<NewNote, "targets"> & {
  targets: (Target & Details)[]
  id: string
  createdAt: string
  status: Status
  /** Whose move it is; `null` while the agent works on it and after it is closed. */
  waitingFor: Actor | null
  thread: Message[]
  install: Install | null
}

const targetShape = {
  tag: z.string(),
  source: z.string().nullable(),
  inside: z.string().nullable(),
  nth: z.int().min(0),
  selector: z.string(),
  text: z.string().max(500),
  classes: z.string().max(5000),
  html: z.string().max(5000),
  box: z.object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() }),
  component: z
    .object({ slot: z.string(), variant: z.string().nullable(), size: z.string().nullable() })
    .nullable(),
  island: z.object({ component: z.string(), directive: z.string() }).nullable(),
}

const details = {
  componentFile: z.string().nullable(),
  tailwind: z
    .object({
      css: z.string(),
      tokens: z.record(z.string(), z.string()),
      better: z.record(z.string(), z.string()),
    })
    .nullable(),
  // Notes from before 0.1.2 do not have it.
  gone: z.boolean().default(false),
}

const newNoteShape = {
  page: z.string(),
  viewport: z.string(),
  comment: z.string().trim().min(1).max(10_000),
  selectedText: z.string().max(1000).nullable(),
  scope: z.enum(["element", "component"]),
  targets: z
    .array(z.object({ ...targetShape, variables: z.record(z.string(), z.string()) }))
    .min(1)
    .max(50),
}

export const newNoteSchema: z.ZodType<NewNote> = z.object(newNoteShape)

export const noteSchema: z.ZodType<Note> = z.object({
  ...newNoteShape,
  targets: z.array(z.object({ ...targetShape, ...details })),
  id: z.string(),
  createdAt: z.string(),
  status: z.enum(statuses),
  waitingFor: z.enum(["agent", "owner"]).nullable(),
  thread: z.array(z.object({ from: z.enum(["agent", "owner"]), text: z.string(), at: z.string() })),
  // Notes from before 0.2.0 do not have it.
  install: z
    .object({
      command: z.array(z.string()),
      state: z.enum(["asked", "running", "done", "failed", "refused"]),
      output: z.string(),
    })
    .nullable()
    .default(null),
})

/** Whether an agent took the note and did not hand it back yet. */
export const isInWork = ({ status, waitingFor }: Note): boolean =>
  status === "acknowledged" && waitingFor !== "owner"
