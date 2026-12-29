import fs from "node:fs"
import path from "node:path"
import { normalizePath } from "vite"

const largest = 512 * 1024
const generated = new Set(["node_modules", ".git", ".astro", ".openotate"])
/** Files that hold passwords and keys; Vite does not give them to a page either. */
const secret = /^\.env(\..*)?$|^\.npmrc$|\.(pem|crt|key)$/

/** The names of the site's files, without packages, the build and secrets. */
export function listFiles(root: string, outDir: string): string[] {
  const files: string[] = []
  const lookIn = (folder: string) => {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      const full = path.join(folder, entry.name)
      if (entry.isDirectory()) {
        if (!generated.has(entry.name) && path.relative(full, outDir) !== "") lookIn(full)
      } else if (entry.isFile() && !secret.test(entry.name)) {
        files.push(normalizePath(path.relative(root, full)))
      }
    }
  }
  lookIn(root)
  return files
}

/** `null` for a large file and for one that is not text, such as a picture. */
export function readText(root: string, file: string): string | null {
  const full = path.join(root, file)
  if (fs.statSync(full).size > largest) return null
  const code = fs.readFileSync(full, "utf8")
  return code.includes("\0") ? null : code
}

/** The text files of the site by name, without hidden ones. */
export function readSite(root: string, outDir: string): Map<string, string> {
  return new Map(
    listFiles(root, outDir)
      .filter((file) => !/(^|\/)\./.test(file))
      .flatMap((file) => {
        const code = readText(root, file)
        return code === null ? [] : [[file, code] as const]
      }),
  )
}
