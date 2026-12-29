import fs from "node:fs"
import path from "node:path"
import { __unstable__loadDesignSystem as loadDesignSystem } from "@tailwindcss/node"
import type { Tailwind } from "../../shared/note.ts"
import { findFile } from "./siteFiles.ts"

type Design = Awaited<ReturnType<typeof loadDesignSystem>>

/**
 * Looks the classes up in the site's own Tailwind theme; `null` when the site has none.
 *
 * @param variables CSS variables with their values on the page, which the theme file alone cannot tell.
 */
export async function readTailwind(
  srcDir: string,
  classes: string[],
  variables: Record<string, string>,
): Promise<Tailwind | null> {
  const file = findFile(srcDir, [".css"], (text) => /@import\s+["']tailwindcss["'/]/.test(text))
  if (!file || classes.length === 0) return null
  const theme = fs.readFileSync(file, "utf8")
  const design = await loadDesignSystem(theme, { base: path.dirname(file) })

  const rules = design.candidatesToCss(classes)
  const css = rules.filter((rule) => rule !== null).join("")
  const tokens: Record<string, string> = {}
  for (const [, name = ""] of css.matchAll(/var\((--[\w-]+)/g)) {
    const value = variables[name] ?? design.resolveThemeValue(name)
    if (value) tokens[name] = value
  }
  const fixed = classes.filter((name, index) => rules[index] && name.includes("["))
  return { css, tokens, better: betterNames(fixed, theme, design) }
}

let last: { theme: string; design: Design } | undefined

/**
 * shortcut: the first call for a theme holds up the dev server for about two seconds, while
 * Tailwind compares all its classes. Move this to a worker if that gets in the way.
 */
function betterNames(classes: string[], theme: string, design: Design): Record<string, string> {
  if (classes.length === 0) return {}
  if (last?.theme !== theme) last = { theme, design }
  const names: Record<string, string> = {}
  for (const name of classes) {
    const [known] = last.design.canonicalizeCandidates([name], { rem: 16 })
    if (known && known !== name) names[name] = known
  }
  return names
}
