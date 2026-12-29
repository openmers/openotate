import fs from "node:fs"
import path from "node:path"
import { z } from "zod"
import { type Note, noteSchema } from "../../shared/note.ts"

const fileSchema = z.object({ version: z.literal(1), notes: z.array(noteSchema) })

/**
 * Reads the saved notes. A file that cannot be understood is moved to `<file>.broken`, so the next
 * save does not overwrite it.
 */
export function readNotes(file: string, warn: (message: string) => void): Note[] {
  if (!fs.existsSync(file)) return []
  try {
    return fileSchema.parse(JSON.parse(fs.readFileSync(file, "utf8"))).notes
  } catch (error) {
    fs.renameSync(file, `${file}.broken`)
    warn(`Could not read ${file}, moved it to ${path.basename(file)}.broken: ${error}`)
    return []
  }
}

export function writeNotes(file: string, notes: readonly Note[]): void {
  writeWhole(file, `${JSON.stringify({ version: 1, notes }, null, 2)}\n`)
}

/** Writes to a second file and renames it, so a crash cannot leave half a file. */
export function writeWhole(file: string, text: string): void {
  const folder = path.dirname(file)
  fs.mkdirSync(folder, { recursive: true })
  // Notes are for the work at hand: git leaves the folder out without a line in the site's .gitignore.
  fs.writeFileSync(path.join(folder, ".gitignore"), "*\n")
  const draft = `${file}.${process.pid}.tmp`
  fs.writeFileSync(draft, text)
  fs.renameSync(draft, file)
}
