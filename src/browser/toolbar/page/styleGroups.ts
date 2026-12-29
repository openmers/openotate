import type { Theme } from "../../../shared/style.ts"

export type StyleName =
  | "background"
  | "color"
  | "borderColor"
  | "size"
  | "weight"
  | "align"
  | "paddingX"
  | "paddingY"
  | "gap"
  | "radius"
  | "shadow"

/** `value` is the CSS value of a color. */
export type Option = { className: string; label: string; value?: string }
export type StyleGroup = {
  name: StyleName
  /** Whether a class, without what stands before its `:`, sets this style. */
  has: (className: string) => boolean
  options: Option[]
}

const steps = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32]

/** The styles the panel offers, with the names of the site's own theme. */
export function styleGroups(theme: Theme): StyleGroup[] {
  const sizes = theme.sizes.map(({ name }) => name)
  const isSize = (name: string) =>
    /^text-\[(\d|\.|length|clamp|calc)/.test(name) ||
    sizes.includes(name.replace(/^text-/, "").replace(/\/.*/, ""))
  const aligns = ["start", "center", "end", "justify"]
  const colors = (prefix: string) =>
    theme.colors.map(({ name, value }) => ({ className: `${prefix}-${name}`, label: name, value }))
  const named = (prefix: string, names: string[]) =>
    names.map((name) => ({ className: name ? `${prefix}-${name}` : prefix, label: name || prefix }))
  const spaces = (prefix: string) => named(prefix, steps.map(String))
  return [
    {
      name: "background",
      has: (name) =>
        /^bg-/.test(name) &&
        !/^bg-(clip|origin|blend|gradient|linear|radial|conic|repeat|no-repeat|cover|contain|center|top|bottom|left|right|auto|fixed|local|scroll|none|size|position|\[(url|image|length|position|size))/.test(
          name,
        ),
      options: colors("bg"),
    },
    {
      name: "color",
      has: (name) =>
        /^text-/.test(name) &&
        !isSize(name) &&
        !/^text-(left|right|start|center|end|justify|wrap|nowrap|balance|pretty|clip|ellipsis|shadow(-.*)?)$/.test(
          name,
        ),
      options: colors("text"),
    },
    {
      name: "borderColor",
      has: (name) =>
        /^border-/.test(name) &&
        !/^border-(\d+|\[\d.*|[xytrblse](-.*)?|solid|dashed|dotted|double|hidden|none|collapse|separate|spacing-.*)$/.test(
          name,
        ),
      options: colors("border"),
    },
    {
      name: "size",
      has: (name) => /^text-/.test(name) && isSize(name),
      options: named("text", sizes),
    },
    {
      name: "weight",
      has: (name) => theme.weights.some((weight) => name === `font-${weight.name}`),
      options: named(
        "font",
        theme.weights.map(({ name }) => name),
      ),
    },
    {
      name: "align",
      has: (name) => /^text-(left|right|start|center|end|justify)$/.test(name),
      options: named("text", aligns),
    },
    { name: "paddingX", has: (name) => /^px-/.test(name), options: spaces("px") },
    { name: "paddingY", has: (name) => /^py-/.test(name), options: spaces("py") },
    { name: "gap", has: (name) => /^gap-(?![xy]-)/.test(name), options: spaces("gap") },
    {
      name: "radius",
      has: (name) => /^rounded(-(?!([trblse]|[tb][lr]|[se][se])(-|$)).+)?$/.test(name),
      options: named("rounded", ["none", ...theme.radii.map(({ name }) => name), "full"]),
    },
    {
      name: "shadow",
      has: (name) => /^shadow(-(none|\[.*|\w+))?$/.test(name) && !isColor(name, theme),
      options: named("shadow", ["none", ...theme.shadows.map(({ name }) => name)]),
    },
  ]
}

const isColor = (name: string, { colors }: Theme) =>
  colors.some((color) => name === `shadow-${color.name}`)

export type Current = { className: string; screen: string }

/**
 * The class that sets a style now.
 *
 * @param screens the names of the screens the window is wide enough for, the smallest first: of
 * `px-4 md:px-8` the second one counts from `md` on.
 */
export function currentOf(group: StyleGroup, classes: string[], screens: string[]): Current | null {
  for (const screen of [...screens].reverse().concat("")) {
    const found = classes.find((name) => isIn(group, name, screen))
    if (found) return { className: found.slice(screen ? screen.length + 1 : 0), screen }
  }
  return null
}

/** The classes to take out and put in for another choice, on the screen the current one is for. */
export function restyle(
  group: StyleGroup,
  classes: string[],
  current: Current | null,
  next: string | null,
): { remove: string[]; add: string[] } {
  const screen = current?.screen ?? ""
  return {
    remove: classes.filter((name) => isIn(group, name, screen)),
    add: next ? [screen ? `${screen}:${next}` : next] : [],
  }
}

function isIn(group: StyleGroup, name: string, screen: string): boolean {
  if (!screen) return group.has(name)
  return name.startsWith(`${screen}:`) && group.has(name.slice(screen.length + 1))
}
