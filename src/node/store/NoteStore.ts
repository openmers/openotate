import { randomUUID } from "node:crypto"
import { type ActionName, applyAction } from "../../shared/actions.ts"
import type { Note } from "../../shared/note.ts"
import { readNotes, writeNotes } from "./noteFile.ts"

/** The one place notes live. The toolbar and the agent both read and change them here. */
export class NoteStore {
  #file: string
  #notes: readonly Note[]
  #listeners = new Set<() => void>()

  constructor(file: string, warn: (message: string) => void) {
    this.#file = file
    this.#notes = readNotes(file, warn)
  }

  list(): readonly Note[] {
    return this.#notes
  }

  /** @throws when there is no such note. */
  get(id: string): Note {
    const note = this.#notes.find((note) => note.id === id)
    if (!note) throw new Error(`No note ${id}`)
    return note
  }

  add(input: Pick<Note, "page" | "viewport" | "comment" | "scope" | "targets">): Note {
    const note: Note = {
      ...input,
      id: randomUUID().slice(0, 8),
      createdAt: new Date().toISOString(),
      status: "pending",
      waitingFor: "agent",
      thread: [],
    }
    this.#save([...this.#notes, note])
    return note
  }

  /** @throws when there is no such note or its status does not allow the action. */
  act(id: string, action: ActionName, text?: string): Note {
    const changed = applyAction(this.get(id), action, text, new Date().toISOString())
    this.#save(this.#notes.map((note) => (note.id === id ? changed : note)))
    return changed
  }

  remove(ids: readonly string[]): void {
    this.#save(this.#notes.filter((note) => !ids.includes(note.id)))
  }

  /** @returns a function that stops listening. */
  onChange(listener: () => void): () => void {
    this.#listeners.add(listener)
    return () => this.#listeners.delete(listener)
  }

  #save(notes: readonly Note[]): void {
    writeNotes(this.#file, notes)
    this.#notes = notes
    for (const listener of this.#listeners) listener()
  }
}
