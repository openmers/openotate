import type { Note } from "../../shared/note.ts"
import type { NoteStore } from "../store/NoteStore.ts"
import type { ChangeLog } from "./ChangeLog.ts"

export type AgentRecorder = {
  /** Records what the agent changed so far; for when it stops without handing its notes back. */
  record: () => void
  /** Counts from an earlier state of the site, when a restart of the server lost it. */
  startFrom: (before: ReadonlyMap<string, string>) => void
  /** Does what the owner asked for, so that it does not count as the agent's. */
  asOwner: <T>(write: () => T) => T
}

/**
 * Records what changes in the site's files while an agent works on a note, from taking it to handing
 * it back. An agent that has several notes at once has it all recorded with the first it hands back.
 */
export function recordAgent(
  store: NoteStore,
  log: ChangeLog,
  readSite: () => Map<string, string>,
): AgentRecorder {
  const inWork = () =>
    store.list().filter((note) => note.status === "acknowledged" && note.waitingFor !== "owner")
  let working: readonly Note[] = inWork()
  let site: ReadonlyMap<string, string> | null = working.length > 0 ? readSite() : null

  const record = (note = working[0]) => {
    if (!site || !note) return
    const now = readSite()
    log.add("agent", note.comment, site, now)
    site = now
  }

  store.onChange(() => {
    const next = inWork()
    const done = working.find(({ id }) => next.every((note) => note.id !== id))
    if (done) record(done)
    working = next
    if (working.length === 0) site = null
    else site ??= readSite()
  })
  return {
    record,
    startFrom(before) {
      if (site) site = before
    },
    asOwner(write) {
      record()
      try {
        return write()
      } finally {
        if (site) site = readSite()
      }
    },
  }
}
