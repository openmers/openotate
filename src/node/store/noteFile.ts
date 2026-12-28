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

/** Writes to a second file and renames it, so a crash cannot leave half a file. */
export function writeNotes(file: string, notes: readonly Note[]): void {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const draft = `${file}.${process.pid}.tmp`
  fs.writeFileSync(draft, `${JSON.stringify({ version: 1, notes }, null, 2)}\n`)
  fs.renameSync(draft, file)
}
