import path from "node:path"
import type { ShownFile } from "../../shared/protocol.ts"
import { listFiles, readText } from "./siteFiles.ts"

/** Coloring takes seconds from here on, and the dev server does nothing else meanwhile. */
const longest = 100_000

/**
 * A file of the site as HTML, colored by Shiki.
 *
 * @throws when it is not one of the files `listFiles` gives.
 */
export async function showFile(root: string, outDir: string, file: string): Promise<ShownFile> {
  if (!listFiles(root, outDir).includes(file)) throw new Error(`${file} is not there any more`)
  const code = readText(root, file)
  if (code === null) return { file, html: null, lines: 0 }
  // Loaded only now: most dev servers never show a file.
  const { bundledLanguages, codeToHtml } = await import("shiki")
  const ending = path.extname(file).slice(1).replace("svg", "xml")
  const lang = code.length < longest && ending in bundledLanguages ? ending : "text"
  const html = await codeToHtml(code, {
    lang,
    theme: "github-dark-default",
    // The background is the one of the panel.
    colorReplacements: { "#0d1117": "transparent" },
  })
  return { file, html, lines: code.split("\n").length }
}
