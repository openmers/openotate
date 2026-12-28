import { type ToServer, type ToToolbar, toServerSchemas } from "../shared/protocol.ts"
import type { NoteStore } from "./store/NoteStore.ts"

/** What Astro gives an integration to talk with its toolbar app. */
export type ToolbarChannel = {
  send: <T>(event: string, payload: T) => void
  on: <T>(event: string, callback: (data: T) => void) => void
}

/** Lets the toolbar change the store, and sends it the notes after every change. */
export function connectToolbar(toolbar: ToolbarChannel, store: NoteStore): void {
  const send = <K extends keyof ToToolbar>(event: K, payload: ToToolbar[K]) =>
    toolbar.send(event, payload)
  const sendNotes = () => send("openotate:notes", { notes: store.list() })

  const on = <K extends keyof ToServer>(event: K, handle: (payload: ToServer[K]) => void) =>
    toolbar.on<unknown>(event, (data) => {
      try {
        handle(toServerSchemas[event].parse(data))
      } catch (error) {
        send("openotate:error", { message: error instanceof Error ? error.message : String(error) })
      }
    })

  on("openotate:hello", sendNotes)
  on("openotate:add", (note) => void store.add(note))
  on("openotate:act", ({ id, action, text }) => void store.act(id, action, text))
  on("openotate:remove", ({ ids }) => store.remove(ids))
  store.onChange(sendNotes)
}
