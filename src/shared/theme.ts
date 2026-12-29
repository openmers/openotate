import { z } from "zod"

/** A value of the theme in the site's own style sheets, once for each block that sets it, such as `.dark`. */
export type ThemeVariable = {
  name: string
  /** The CSS variable that holds it. */
  variable: string
  /** Else it is a length. */
  color: boolean
  values: { file: string; block: string; value: string }[]
}

export const variableEditSchema = z.object({
  file: z.string(),
  block: z.string(),
  variable: z.string().regex(/^--[\w-]+$/),
  // Nothing that could end the declaration and start another.
  value: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .regex(/^(?!.*\/\*)[^;{}<>\\"'\n]+$/),
})
/** A new value for a variable of the theme. */
export type VariableEdit = z.infer<typeof variableEditSchema>
