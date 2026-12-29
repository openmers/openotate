import { randomUUID } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { z } from "zod"
import { type Change, changeSchema, type FileChange } from "../../shared/change.ts"
import { writeWhole } from "../store/noteFile.ts"
import { diffText, undoText } from "./textDiff.ts"

const longest = 100

/** What was changed through Openotate, newest first, so that any one of it can be undone. */
export class ChangeLog {
  #root: string
  #file: string
  #changes: readonly Change[]
  #listeners: ((change: Change) => void)[] = []

  constructor(root: string, file: string) {
    this.#root = root
    this.#file = file
    this.#changes = read(file)
  }

  list(): readonly Change[] {
    return this.#changes
  }

  /** Compares the files, given by name; one that is not in a map does not exist there. */
  add(
    by: Change["by"],
    note: string | null,
    before: ReadonlyMap<string, string>,
    after: ReadonlyMap<string, string>,
  ): void {
    const files = [...new Set([...before.keys(), ...after.keys()])].flatMap((file) =>
      compare(file, before.get(file), after.get(file)),
    )
    if (files.length === 0) return
    const change: Change = {
      id: randomUUID().slice(0, 8),
      at: new Date().toISOString(),
      by,
      note,
      files,
      state: "made",
    }
    this.#save([change, ...this.#changes].slice(0, longest), change)
  }

  /** Undoes all of a change or, when a part of it changed again since, nothing. */
  undo(id: string): void {
    const change = this.#changes.find((change) => change.id === id)
    if (!change || change.state === "undone") return
    const undone = change.files.map((file) => [file.file, this.#before(file)] as const)
    const possible = undone.every(([, code]) => code !== undefined)
    if (possible) {
      for (const [file, code] of undone) {
        const full = path.join(this.#root, file)
        if (typeof code !== "string") fs.rmSync(full)
        else {
          fs.mkdirSync(path.dirname(full), { recursive: true })
          fs.writeFileSync(full, code)
        }
      }
    }
    const state = possible ? "undone" : "blocked"
    this.#save(
      this.#changes.map((one) => (one === change ? { ...one, state } : one)),
      change,
    )
  }

  /** The listener gets the change that was made or undone. */
  onChange(listener: (change: Change) => void): void {
    this.#listeners.push(listener)
  }

  /** The code without the change, `null` for no file, `undefined` when it cannot be undone. */
  #before(change: FileChange): string | null | undefined {
    const full = path.join(this.#root, change.file)
    const now = fs.existsSync(full) ? fs.readFileSync(full, "utf8") : null
    if (change.kind === "changed") {
      return now === null ? undefined : (undoText(now, change.hunks) ?? undefined)
    }
    if (change.kind === "deleted") return now === null ? change.code : undefined
    return now === change.code ? null : undefined
  }

  #save(changes: readonly Change[], change: Change): void {
    writeWhole(this.#file, `${JSON.stringify(changes, null, 2)}\n`)
    this.#changes = changes
    for (const listener of this.#listeners) listener(change)
  }
}

function compare(file: string, before?: string, after?: string): FileChange[] {
  if (before === after) return []
  if (before === undefined) return [{ kind: "created", file, code: after ?? "" }]
  if (after === undefined) return [{ kind: "deleted", file, code: before }]
  return [{ kind: "changed", file, hunks: diffText(before, after) }]
}

function read(file: string): Change[] {
  try {
    return z.array(changeSchema).parse(JSON.parse(fs.readFileSync(file, "utf8")))
  } catch {
    // Not there before the first change. The code itself is never only here.
    return []
  }
}
