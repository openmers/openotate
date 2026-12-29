import fs from "node:fs"
import path from "node:path"
import { normalizePath } from "vite"
import type { Note } from "../../shared/note.ts"
import type { NoteStore } from "../store/NoteStore.ts"
import { readCode, writeCode } from "./codeFile.ts"
import { movedPlaces } from "./movedPlaces.ts"

type Target = Note["targets"][number]
type Watcher = { on: (event: "add" | "change", listener: (file: string) => void) => unknown }

/**
 * Keeps the source of every note right while the files change under it, and catches up with what
 * changed while the dev server was off.
 *
 * @param codeFile where the code of the notes is saved for that.
 */
export function followCode(
  root: string,
  store: NoteStore,
  watcher: Watcher,
  codeFile: string,
): void {
  // The code each target was last found in, by note and index. One that is gone keeps the code it
  // was in, so it is found again when the edit is undone.
  let seen = readCode(codeFile)
  let saved = new Map(seen)
  const save = () => {
    if (saved.size === seen.size && [...seen].every(([key, code]) => saved.get(key) === code))
      return
    writeCode(codeFile, seen)
    saved = new Map(seen)
  }

  const look = () => {
    const files = new Map<string, string>()
    const codeOf = (file: string) => {
      const code = files.get(file) ?? read(path.join(root, file))
      files.set(file, code)
      return code
    }
    const next = new Map<string, string>()
    for (const note of store.list()) {
      for (const [index, target] of note.targets.entries()) {
        const [file] = split(target)
        const key = `${note.id}/${index}`
        if (file) next.set(key, seen.get(key) ?? codeOf(file))
      }
    }
    seen = next
    save()
  }

  const follow = (changed: string) => {
    const file = normalizePath(path.relative(root, changed))
    if (!store.list().some((note) => note.targets.some((target) => split(target)[0] === file)))
      return
    const code = read(changed)
    const moves = new Map<string, Map<string, string> | null>()
    store.moveTargets((target, id, index) => {
      const key = `${id}/${index}`
      const before = seen.get(key)
      const [targetFile, place] = split(target)
      if (targetFile !== file || before === undefined) return target
      if (!moves.has(before)) moves.set(before, movedPlaces(file, before, code))
      const moved = moves.get(before)
      if (!moved) return target
      const to = moved.get(place)
      if (!to) return target.gone ? target : { ...target, gone: true }
      seen.set(key, code)
      if (to === place && !target.gone) return target
      return { ...target, [target.source ? "source" : "inside"]: `${file}:${to}`, gone: false }
    })
    save()
  }

  look()
  const files = store.list().flatMap((note) => note.targets.map((target) => split(target)[0]))
  for (const file of new Set(files)) follow(path.join(root, file))
  store.onChange(look)
  watcher.on("change", follow)
  // Some editors save by putting a new file in place of the old one.
  watcher.on("add", follow)
}

function split({ source, inside }: Target): [file: string, place: string] {
  const [, file = "", place = ""] = /^(.+?):(\d+:\d+)$/.exec(source ?? inside ?? "") ?? []
  return [file, place]
}

const read = (file: string): string => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "")
