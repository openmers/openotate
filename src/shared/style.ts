import { z } from "zod"

/** A name of the site's Tailwind theme with its CSS value; an empty name is for `rounded` alone. */
export type Token = { name: string; value: string }
/** What the site's Tailwind theme offers, so that a style is chosen from it. */
export type Theme = {
  colors: Token[]
  sizes: Token[]
  weights: Token[]
  radii: Token[]
  shadows: Token[]
  /** The smallest width of each screen, the smallest first. */
  screens: Token[]
  variables: ThemeVariable[]
}
/** A value of the theme in the site's own style sheets, once for each block that sets it, such as `.dark`. */
export type ThemeVariable = {
  name: string
  /** The CSS variable that holds it. */
  variable: string
  /** Else it is a length. */
  color: boolean
  values: { file: string; block: string; value: string }[]
}

/** An attribute as the code has it; `null` for a value that is more than a text. */
export type Prop = { name: string; value: string | null }
/** The choices a component gives, such as `variant`. */
export type Choice = { name: string; options: string[]; chosen: string | null }
/** What the code says about the element at `source`. */
export type ElementCode = { source: string; name: string; props: Prop[]; choices: Choice[] }

export const elementEditSchema = z.object({
  /** Comes back with the result. */
  id: z.string(),
  source: z.string(),
  change: z.union([
    z.object({
      prop: z.string().regex(/^[\w:@.-]+$/),
      /** `null` takes it away. */
      value: z.string().max(2000).nullable(),
    }),
    z.object({ remove: z.array(z.string()), add: z.array(z.string().regex(/^[^\s"'`{}<>\\]+$/)) }),
  ]),
})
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

/** A change of an attribute or of the classes of one element in the code. */
export type ElementEdit = z.infer<typeof elementEditSchema>
