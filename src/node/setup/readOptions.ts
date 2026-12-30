import path from "node:path"
import { normalizePath } from "vite"
import { z } from "zod"
import { libraries } from "../../shared/library.ts"
import {
  clicks,
  type EditorOptions,
  type EditorSetup,
  type Options,
  type Setup,
  sideParts,
  topBarParts,
} from "../../shared/setup.ts"

const library = z.enum(libraries)
const group = z.strictObject({
  title: z.string().min(1),
  files: z.string().optional(),
  items: z
    .array(
      z.strictObject({
        name: z.string().min(1),
        from: z.string().min(1),
        page: z.url({ protocol: /^https?$/ }).optional(),
        help: z.string().optional(),
      }),
    )
    .optional(),
})
const editor = {
  components: z.union([library, z.array(z.union([library, z.literal("site"), group]))]).optional(),
  side: z.array(z.string()).min(1).optional(),
  topBar: z.union([z.literal(false), z.array(z.enum(topBarParts))]).optional(),
  clicks: z.array(z.enum(clicks)).min(1).optional(),
}
const text = z.string().min(1)
const optionsSchema: z.ZodType<Options> = z
  .strictObject({
    ...editor,
    panels: z
      .array(z.strictObject({ name: text, icon: text.optional(), entrypoint: text }))
      .optional(),
    editors: z
      .array(z.strictObject({ ...editor, name: text, pages: z.union([text, z.array(text)]) }))
      .optional(),
  })
  .superRefine(({ side, panels = [], editors = [] }, context) => {
    const names = panels.map(({ name }) => name)
    const known = new Set<string>([...sideParts, ...names])
    if (known.size < sideParts.length + names.length) {
      context.addIssue({ code: "custom", path: ["panels"], message: "Two parts have one name" })
    }
    const check = (parts: string[] | undefined, at: (string | number)[]) => {
      for (const part of parts ?? []) {
        if (known.has(part)) continue
        const message = `There is no "${part}"; there are ${[...known].join(", ")}`
        context.addIssue({ code: "custom", path: at, message })
      }
    }
    check(side, ["side"])
    editors.forEach((one, index) => {
      check(one.side, ["editors", index, "side"])
    })
  })

/** @throws with what is wrong in the Astro config. */
export function checkOptions(options: Options): Options {
  const { data, error } = optionsSchema.safeParse(options)
  if (error) throw new Error(`openotate() in the Astro config:\n${z.prettifyError(error)}`)
  return data
}

/** Fills in what the options leave out. `base` is where the dev server has the site. */
export function setupOf(options: Options, root: string, base: string): Setup {
  const { panels = [], editors = [], ...all } = options
  const usual: EditorOptions = {
    side: [...sideParts.slice(0, -1), ...panels.map(({ name }) => name), "settings"],
    topBar: [...topBarParts],
    clicks: [...clicks],
  }
  const fill = (own: EditorOptions, name: string | null, pages: string[]): EditorSetup => {
    const components = own.components ?? all.components
    const sources = Array.isArray(components) ? components : (["site", ...libraries] as const)
    const listed = libraries.filter((one) => sources.includes(one))
    const [only = null] = listed.length === 1 ? listed : []
    return {
      name,
      pages,
      sources: [...sources],
      library: typeof components === "string" ? components : only,
      side: own.side ?? all.side ?? usual.side ?? [],
      topBar: (own.topBar ?? all.topBar ?? usual.topBar) || null,
      clicks: own.clicks ?? all.clicks ?? usual.clicks ?? [],
    }
  }
  return {
    editors: [
      ...editors.map(({ name, pages, ...own }) => fill(own, name, [pages].flat())),
      fill({}, null, []),
    ],
    panels: panels.map(({ name, icon, entrypoint }) => ({
      name,
      icon: icon ?? null,
      address: base.replace(/\/?$/, "/") + addressOf(entrypoint, root),
    })),
  }
}

/** Where Vite serves a module, without the slash before it. */
function addressOf(entrypoint: string, root: string): string {
  if (!entrypoint.startsWith(".") && !path.isAbsolute(entrypoint)) return `@id/${entrypoint}`
  const file = path.resolve(root, entrypoint)
  const inside = normalizePath(path.relative(root, file))
  return inside.startsWith("..") ? `@fs/${normalizePath(file).replace(/^\//, "")}` : inside
}
