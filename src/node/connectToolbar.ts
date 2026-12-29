import type { Library } from "../shared/library.ts"
import type { NewNote, Note } from "../shared/note.ts"
import {
  type EditResult,
  type ShownFile,
  type TextEdit,
  type ToServer,
  type ToToolbar,
  toServerSchemas,
} from "../shared/protocol.ts"
import type { ElementCode, ElementEdit, Theme, VariableEdit } from "../shared/style.ts"
import type { ChangeLog } from "./changes/ChangeLog.ts"
import type { ClaudeWorker } from "./claude/claudeWorker.ts"
import type { Installer } from "./install/installer.ts"
import { componentNames } from "./library/componentNames.ts"
import type { NoteStore } from "./store/NoteStore.ts"

/** What Astro gives an integration to talk with its toolbar app. */
export type ToolbarChannel = {
  send: <T>(event: string, payload: T) => void
  on: <T>(event: string, callback: (data: T) => void) => void
}

/** Lets the toolbar change the store, and sends it the notes after every change. */
export function connectToolbar(
  toolbar: ToolbarChannel,
  store: NoteStore,
  addDetails: (targets: NewNote["targets"]) => Promise<Note["targets"]>,
  openFile: (source: string) => Promise<never>,
  editText: (edit: TextEdit) => EditResult,
  claude: ClaudeWorker,
  installer: Installer,
  log: ChangeLog,
  undo: (id: string) => void,
  preset: Library | null,
  files: { list: () => string[]; show: (file: string) => Promise<ShownFile> },
  style: {
    theme: () => Promise<Theme | null>
    read: (source: string, slot: string | null) => ElementCode | null
    edit: (edit: ElementEdit) => boolean
    setVariable: (edit: VariableEdit) => void
  },
): void {
  const send = <K extends keyof ToToolbar>(event: K, payload: ToToolbar[K]) =>
    toolbar.send(event, payload)
  const sendNotes = () => send("openotate:notes", { notes: store.list() })
  const sendClaude = () => send("openotate:claude", claude.state())
  const sendChanges = () => send("openotate:changes", { changes: log.list() })

  const on = <K extends keyof ToServer>(event: K, handle: (payload: ToServer[K]) => unknown) =>
    toolbar.on<unknown>(event, async (data) => {
      try {
        await handle(toServerSchemas[event].parse(data))
      } catch (error) {
        send("openotate:error", { message: error instanceof Error ? error.message : String(error) })
      }
    })

  on("openotate:hello", () => {
    sendNotes()
    sendClaude()
    sendChanges()
  })
  on("openotate:add", async (note) =>
    store.add({ ...note, targets: await addDetails(note.targets) }),
  )
  on("openotate:act", ({ id, action, text }) => store.act(id, action, text))
  on("openotate:remove", ({ ids }) => store.remove(ids))
  on("openotate:open", ({ source }) => openFile(source))
  on("openotate:edit", (edit) => send("openotate:edited", { id: edit.id, result: editText(edit) }))
  on("openotate:claude", ({ on }) => claude.turn(on))
  on("openotate:installs", ({ on }) => claude.allowInstalls(on))
  on("openotate:install", ({ id, yes }) => installer.answer(id, yes))
  on("openotate:undo", ({ id }) => undo(id))
  on("openotate:files", () => send("openotate:files", { files: files.list() }))
  on("openotate:show", async ({ file }) => send("openotate:shown", await files.show(file)))
  on("openotate:components", async ({ library: chosen }) => {
    const library = chosen ?? preset
    const names = library ? await componentNames(library) : []
    send("openotate:components", { library, names })
  })
  on("openotate:theme", async () => send("openotate:theme", { theme: await style.theme() }))
  on("openotate:inspect", ({ source, slot }) => {
    const element = style.read(source, slot)
    if (element) send("openotate:inspected", element)
  })
  on("openotate:change", (edit) =>
    send("openotate:changed", { id: edit.id, written: style.edit(edit) }),
  )
  on("openotate:setVariable", (edit) => style.setVariable(edit))
  store.onChange(sendNotes)
  claude.onChange(sendClaude)
  log.onChange(sendChanges)
}
