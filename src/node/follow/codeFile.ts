import fs from "node:fs"
import { z } from "zod"
import { writeWhole } from "../store/noteFile.ts"

/** Many targets share one code, so it is saved once with their keys. */
const fileSchema = z.array(z.object({ code: z.string(), targets: z.array(z.string()) }))

/** Reads the code each target was last found in. Without it notes still work, so nothing is reported. */
export function readCode(file: string): Map<string, string> {
  try {
    const saved = fileSchema.parse(JSON.parse(fs.readFileSync(file, "utf8")))
    return new Map(saved.flatMap(({ code, targets }) => targets.map((key) => [key, code])))
  } catch {
    return new Map()
  }
}

export function writeCode(file: string, seen: ReadonlyMap<string, string>): void {
  const targets = new Map<string, string[]>()
  for (const [key, code] of seen) targets.set(code, [...(targets.get(code) ?? []), key])
  writeWhole(file, JSON.stringify([...targets].map(([code, targets]) => ({ code, targets }))))
}
