import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { openFile } from "./openFile.ts"

let dir: string
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "openotate editor-"))
  fs.writeFileSync(path.join(dir, "a.astro"), "")
})
afterEach(() => {
  vi.unstubAllEnvs()
  fs.rmSync(dir, { recursive: true })
})

/** An editor that writes down what it is asked to open. */
function useEditor(name: string) {
  const editor = path.join(dir, name)
  fs.writeFileSync(editor, `#!/bin/sh\necho "$@" > "${dir}/asked"\n`, { mode: 0o755 })
  vi.stubEnv("LAUNCH_EDITOR", editor)
  return () => fs.readFileSync(path.join(dir, "asked"), "utf8").trim()
}

test.each([
  ["code", (file: string) => `-r -g ${file}:11:5`],
  ["kate", (file: string) => `-l 11 -c 5 ${file}`],
])("tells %s the line in its own way", async (name, expected) => {
  const asked = useEditor(name)
  openFile(dir, "a.astro:11:5").catch(() => {})
  await vi.waitFor(() => expect(asked()).toBe(expected(path.join(dir, "a.astro"))))
})

test("says so when the file or the editor is not there", async () => {
  vi.stubEnv("LAUNCH_EDITOR", "no-such-editor")
  await expect(openFile(dir, "gone.astro:1:1")).rejects.toThrow("not there any more")
  await expect(openFile(dir, "a.astro:1:1")).rejects.toThrow("Could not open a.astro")
})

test("starts an installed editor when none runs", async () => {
  const asked = useEditor("subl")
  vi.stubEnv("LAUNCH_EDITOR", undefined)
  vi.stubEnv("VISUAL", undefined)
  vi.stubEnv("EDITOR", undefined)
  // Also hides `ps`, so an editor that runs on this computer is not found.
  vi.stubEnv("PATH", dir)
  openFile(dir, "a.astro:11:5").catch(() => {})
  await vi.waitFor(() => expect(asked()).toBe(`${path.join(dir, "a.astro")}:11:5`))
})
