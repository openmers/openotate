import fs from "node:fs"
import path from "node:path"
import { normalizePath } from "vite"

const largest = 512 * 1024

/** The text files of the site by name, without packages, hidden files and the build. */
export function readSite(root: string, outDir: string): Map<string, string> {
  const files = new Map<string, string>()
  const readFolder = (folder: string) => {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") continue
      const full = path.join(folder, entry.name)
      if (entry.isDirectory()) {
        if (path.relative(full, outDir) !== "") readFolder(full)
      } else if (entry.isFile() && fs.statSync(full).size <= largest) {
        const code = fs.readFileSync(full, "utf8")
        // A picture or a font.
        if (!code.includes("\0")) files.set(normalizePath(path.relative(root, full)), code)
      }
    }
  }
  readFolder(root)
  return files
}
