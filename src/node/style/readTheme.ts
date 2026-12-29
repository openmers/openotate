import fs from "node:fs"
import path from "node:path"
import { __unstable__loadDesignSystem as loadDesignSystem } from "@tailwindcss/node"
import type { Theme, Token } from "../../shared/style.ts"
import { findFile } from "../describe/siteFiles.ts"
import { themeVariables } from "./themeVariables.ts"

/** The names a style of the site can use; `null` when the site has no Tailwind theme. */
export async function readTheme(root: string, srcDir: string): Promise<Theme | null> {
  const file = findFile(srcDir, [".css"], (text) => /@import\s+["']tailwindcss["'/]/.test(text))
  if (!file) return null
  const { theme } = await loadDesignSystem(fs.readFileSync(file, "utf8"), {
    base: path.dirname(file),
  })
  const read = (space: `--${string}`): (Token & { own: boolean })[] =>
    [...theme.namespace(space)]
      // `text-sm--line-height` belongs to `text-sm`.
      .filter(([name]) => !name?.includes("--"))
      .map(([name, value]) => ({
        name: name ?? "",
        value,
        own: !theme.hasDefault(name === null ? space : `${space}-${name}`),
      }))
  const plain = (tokens: ReturnType<typeof read>): Token[] =>
    tokens.map(({ name, value }) => ({ name, value }))
  const colors = read("--color")
  const own = colors.filter((color) => color.own)
  const used = plain(own.length > 0 ? own : colors)
  return {
    // The 200 and more colors Tailwind comes with are not the theme of a site that has its own.
    colors: used,
    sizes: plain(read("--text")).filter(({ name }) => !/^(color|shadow)(-|$)/.test(name)),
    weights: plain(read("--font-weight")),
    radii: plain(read("--radius")),
    shadows: plain(read("--shadow")),
    screens: plain(read("--breakpoint")).sort(
      (a, b) => Number.parseFloat(a.value) - Number.parseFloat(b.value),
    ),
    variables: themeVariables(root, srcDir, used),
  }
}
