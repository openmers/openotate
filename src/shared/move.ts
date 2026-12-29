import { z } from "zod"

const markedSchema = z.object({
  /** The mark of the element. */
  source: z.string().nullable(),
  /** Which of the elements with this mark it is, and how many the page has. */
  nth: z.number().int().min(0),
  count: z.number().int().min(0),
})
export type MarkedElement = z.infer<typeof markedSchema>

export const moveSchema = z.object({
  /** Comes back with the result. */
  id: z.number(),
  moved: markedSchema,
  target: markedSchema,
  where: z.enum(["before", "after", "inside"]),
  /** The files that wrote something on the page. */
  files: z.array(z.string()),
})
/** An element the owner moved on the page, to be moved in the code. */
export type ElementMove = z.infer<typeof moveSchema>

export const elementActionSchema = moveSchema.pick({ id: true, files: true }).extend({
  action: z.enum(["copy", "remove"]),
  element: markedSchema,
})
/** An element of the page to be copied or removed in the code. */
export type ElementAction = z.infer<typeof elementActionSchema>
