import { spawn } from "node:child_process"
import fs from "node:fs"
import type { ClaudeState } from "../../shared/protocol.ts"
import type { NoteStore } from "../store/NoteStore.ts"
import { writeWhole } from "../store/noteFile.ts"

const prompt = `Work on the notes of the openotate MCP server until none needs you.
Call watch with timeoutSeconds 1. For each note: acknowledge it, change the code, and hand it back with feedback. Then call watch again, and stop when it returns an empty list.
Nobody reads your messages here. You cannot run commands. When a note needs a package or a component that is not there, read the page the owner gave, if any, with read_page, and call install: do not write that code yourself, and end when it says the owner has to answer. A component that is already in the site needs no install, but its page still shows how to use it. After an install, read the new files; a component can need others of the same registry.
When a note is not clear, use ask.
Write to the owner in the language of the note.`

const longest = 15 * 60_000

export type ClaudeWorker = {
  state: () => ClaudeState
  /** @throws when other computers can reach the dev server. */
  turn: (on: boolean) => void
  /** @throws when other computers can reach the dev server. */
  allowInstalls: (on: boolean) => void
  /** @throws when other computers can reach the dev server. */
  checkLocal: () => void
  /** Tells where the dev server listens; nothing starts before. */
  connect: (url: string, onlyThisComputer: boolean) => void
  onChange: (listener: () => void) => void
  stop: () => void
}

/**
 * Starts Claude Code for the notes that wait for an agent, one run at a time, while the owner has
 * this turned on. It can read and edit files of the site, and not run commands.
 */
export function claudeWorker(
  root: string,
  store: NoteStore,
  file: string,
  command = "claude",
): ClaudeWorker {
  let state: ClaudeState = { ...readSettings(file), working: false, error: null }
  let url: string | null = null
  let open = false
  let stopRun = () => {}
  const listeners: (() => void)[] = []
  /** Notes as they were when a run started, so one that Claude leaves is not tried forever. */
  const tried = new Set<string>()

  const set = (change: Partial<ClaudeState>) => {
    state = { ...state, ...change }
    for (const listener of listeners) listener()
  }

  const work = () => {
    if (!state.on || state.working || !url || open) return
    const notes = store.list().filter((note) => note.waitingFor === "agent")
    const waiting = notes.map(
      ({ id, thread, install }) => `${id}:${thread.length}:${install?.state}:${install?.command}`,
    )
    if (waiting.every((note) => tried.has(note))) return
    for (const note of waiting) tried.add(note)
    set({ working: true, error: null })
    const { stop, done } = run(command, root, url)
    stopRun = stop
    done.then((error) => {
      set({ working: false, error })
      work()
    })
  }

  const save = () =>
    writeWhole(file, `${JSON.stringify({ claude: state.on, installs: state.installs })}\n`)
  const checkLocal = () => {
    if (open) throw new Error("Not while other computers can open this site")
  }

  store.onChange(work)
  return {
    state: () => state,
    turn(on) {
      if (on) checkLocal()
      tried.clear()
      set({ on, error: null })
      save()
      work()
    },
    allowInstalls(installs) {
      if (installs) checkLocal()
      set({ installs, error: null })
      save()
    },
    checkLocal,
    connect(address, onlyThisComputer) {
      url = address
      open = !onlyThisComputer
      if (open) set({ on: false, installs: false })
      work()
    },
    onChange: (listener) => listeners.push(listener),
    stop() {
      url = null
      stopRun()
    },
  }
}

/** `done` gives what went wrong, or `null`. */
function run(command: string, root: string, url: string) {
  const mcp = { mcpServers: { openotate: { type: "http", url } } }
  const child = spawn(
    command,
    [
      "--print",
      ...["--tools", "Read,Edit,Write,Glob,Grep"],
      ...["--allowedTools", "mcp__openotate"],
      ...["--permission-mode", "acceptEdits"],
      ...["--mcp-config", JSON.stringify(mcp)],
      "--strict-mcp-config",
      "--no-session-persistence",
    ],
    { cwd: root, timeout: longest },
  )
  let said = ""
  for (const stream of [child.stdout, child.stderr]) {
    stream.setEncoding("utf8").on("data", (text: string) => {
      said = (said + text).slice(-300)
    })
  }
  // A program that is not there or ends early does not read this; `error` or `close` tells.
  child.stdin.on("error", () => {})
  child.stdin.end(prompt)
  const done = new Promise<string | null>((resolve) => {
    child.on("error", (error: NodeJS.ErrnoException) =>
      resolve(
        error.code === "ENOENT"
          ? "Claude Code is not installed, or the dev server cannot find the command `claude`."
          : `Claude Code did not start: ${error.message}`,
      ),
    )
    child.on("close", (code) =>
      resolve(code === 0 ? null : `Claude Code stopped before it was done. ${said.trim()}`.trim()),
    )
  })
  return { stop: () => child.kill(), done }
}

function readSettings(file: string): Pick<ClaudeState, "on" | "installs"> {
  try {
    const { claude, installs } = JSON.parse(fs.readFileSync(file, "utf8"))
    return { on: claude === true, installs: installs === true }
  } catch {
    // Not there until the owner turns something on.
    return { on: false, installs: false }
  }
}
