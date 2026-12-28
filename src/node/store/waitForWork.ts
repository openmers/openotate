import type { Note } from "../../shared/note.ts"
import type { NoteStore } from "./NoteStore.ts"

/**
 * Resolves with the notes that wait for the agent: at once when there are some, otherwise when one
 * arrives. Resolves with an empty list after `timeoutMs` or when `signal` aborts.
 */
export function waitForWork(
  store: NoteStore,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<Note[]> {
  const work = () => store.list().filter((note) => note.waitingFor === "agent")
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer)
      stop()
      signal?.removeEventListener("abort", finish)
      resolve(work())
    }
    const timer = setTimeout(finish, timeoutMs)
    const stop = store.onChange(() => {
      if (work().length > 0) finish()
    })
    signal?.addEventListener("abort", finish)
    if (work().length > 0 || signal?.aborted) finish()
  })
}
