import fs from "node:fs"
import path from "node:path"

/** The first file under `dir` with one of the extensions whose text passes. */
export function findFile(
  dir: string,
  extensions: string[],
  passes: (text: string) => boolean,
): string | null {
  for (const entry of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !extensions.includes(path.extname(entry.name))) continue
    const file = path.join(entry.parentPath, entry.name)
    if (passes(fs.readFileSync(file, "utf8"))) return file
  }
  return null
}
