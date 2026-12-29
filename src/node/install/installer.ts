import { spawn } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { stripVTControlCharacters } from "node:util"
import type { Install } from "../../shared/note.ts"
import { diffText } from "../changes/textDiff.ts"
import type { NoteStore } from "../store/NoteStore.ts"
import { type InstallRequest, installCommand } from "./installCommand.ts"

const longest = 5 * 60_000
/** What a package manager itself changes. */
const ofManager =
  /(^|\/)(package\.json|package-lock\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|yarn\.lock|bun\.lockb?)$/

export type Installer = {
  /** An agent asks; the owner answers in the panel, or did for all of them in the settings. */
  ask: (id: string, request: InstallRequest) => void
  answer: (id: string, yes: boolean) => void
}

type Run = { before?: ReadonlyMap<string, string>; result: Promise<Install> }

/**
 * Outside the installer, because Astro restarts its server when package.json changes, so in the
 * middle of an install: the installer of the new server has to find it here.
 */
const runs = new Map<string, Run>()
/** Two at once would write the same package.json. */
let last: Promise<unknown> = Promise.resolve()

/** Runs what an agent asks to install, once the owner agrees, and gives the note back to the agent. */
export function installer(
  root: string,
  store: NoteStore,
  readSite: () => Map<string, string>,
  /** Throws when other computers can reach the dev server. */
  check: () => void,
  agreed: () => boolean,
  /** Gets the files as they were before an install that began before the server restarted. */
  onResume: (before: ReadonlyMap<string, string>) => void,
): Installer {
  const finish = async (id: string, { result }: Run) => {
    const install = await result
    runs.delete(id)
    // The owner can have deleted or closed the note meanwhile.
    const note = store.list().find((note) => note.id === id)
    if (!note) return
    const goesOn = note.status === "acknowledged" && !note.waitingFor
    store.update(id, { install, ...(goesOn && { waitingFor: "agent" }) })
  }

  for (const { id, install } of store.list()) {
    if (install?.state !== "running") continue
    const run = runs.get(id)
    if (run) {
      if (run.before) onResume(run.before)
      void finish(id, run)
    } else {
      // The dev server stopped in the middle.
      store.update(id, { install: { ...install, state: "asked" }, waitingFor: "owner" })
    }
  }

  const start = (id: string, install: Install) => {
    store.update(id, { install: { ...install, state: "running" }, waitingFor: null })
    const current: Run = {
      result: last.then(async () => {
        const before = readSite()
        current.before = before
        const { ok, output } = await run(root, install.command)
        const kept = keepFiles(root, before, readSite())
        return {
          ...install,
          state: ok ? "done" : "failed",
          output: [output, ...kept].join("\n").trim(),
        }
      }),
    }
    last = current.result.catch(() => {})
    runs.set(id, current)
    void finish(id, current)
  }

  return {
    ask(id, request) {
      check()
      const command = installCommand(root, request)
      if (store.get(id).status === "pending") store.act(id, "acknowledge")
      store.act(id, "ask")
      const install: Install = { command, state: "asked", output: "" }
      if (agreed()) start(id, install)
      else store.update(id, { install })
    },
    answer(id, yes) {
      check()
      const { install } = store.get(id)
      if (install?.state !== "asked") return
      if (yes) start(id, install)
      else store.update(id, { install: { ...install, state: "refused" }, waitingFor: "agent" })
    },
  }
}

/**
 * Puts back the files that were there before: a registry has its own `button.tsx`, and the owner may
 * have changed theirs.
 *
 * shortcut: also puts back what the owner saves in these seconds, which matters once installs are slow.
 *
 * @returns what the agent should know about them.
 */
function keepFiles(
  root: string,
  before: ReadonlyMap<string, string>,
  after: ReadonlyMap<string, string>,
): string[] {
  return [...before].flatMap(([file, code]) => {
    const now = after.get(file)
    if (now === code || ofManager.test(file)) return []
    const full = path.join(root, file)
    fs.mkdirSync(path.dirname(full), { recursive: true })
    fs.writeFileSync(full, code)
    const wanted = file.endsWith(".css") && now !== undefined ? diffText(code, now) : []
    return [
      `${file} was there already and stays as it was.`,
      ...wanted.map((hunk) => `The installer wanted to add to it:\n${hunk.after}`),
    ]
  })
}

function run(root: string, [command = "", ...args]: string[]) {
  return new Promise<{ ok: boolean; output: string }>((resolve) => {
    let output = ""
    const child = spawn(command, args, {
      cwd: root,
      timeout: longest,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, NO_COLOR: "1" },
      // Package managers are `.cmd` files there. The names have no sign that a shell reads.
      shell: process.platform === "win32",
    })
    for (const stream of [child.stdout, child.stderr]) {
      stream.setEncoding("utf8").on("data", (text: string) => {
        output = (output + stripVTControlCharacters(text)).slice(-2000)
      })
    }
    child.on("error", (error) => resolve({ ok: false, output: error.message }))
    child.on("close", (code) => resolve({ ok: code === 0, output }))
  })
}
