import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { readSite } from "../files/siteFiles.ts"
import { NoteStore } from "../store/NoteStore.ts"
import { installCommand } from "./installCommand.ts"
import { installer } from "./installer.ts"

let root: string
let store: NoteStore
const write = (file: string, code: string) => fs.writeFileSync(path.join(root, file), code)
const read = (file: string) => fs.readFileSync(path.join(root, file), "utf8")

/** A package manager that writes down what it is asked and changes some files. */
const manager = `#!/bin/sh
echo "$@" >> asked
echo '{"new":1}' > package.json
echo theirs > button.tsx
echo new > carousel.tsx
printf 'a{}\\nb{}\\n' > site.css
sleep 0.2
echo Installed
`
const setUp = (agreed = false, onResume = (_: ReadonlyMap<string, string>) => {}) =>
  installer(
    root,
    store,
    () => readSite(root, path.join(root, "dist")),
    () => {},
    () => agreed,
    onResume,
  )
const add = () =>
  store.add({
    page: "/",
    viewport: "1x1",
    comment: "A carousel",
    selectedText: null,
    scope: "element",
    targets: [],
  }).id

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "openotate-"))
  store = new NoteStore(path.join(root, ".openotate/notes.json"), () => {})
  fs.mkdirSync(path.join(root, ".bin"))
  fs.writeFileSync(path.join(root, ".bin/pnpm"), manager, { mode: 0o755 })
  vi.stubEnv("PATH", `${path.join(root, ".bin")}:${process.env.PATH}`)
  write("pnpm-lock.yaml", "")
  write("package.json", "{}\n")
  write("button.tsx", "mine\n")
  write("site.css", "a{}\n")
})
afterEach(() => {
  vi.unstubAllEnvs()
  fs.rmSync(root, { recursive: true })
})

test("installs after the owner agrees, and keeps the files that were there", async () => {
  const id = add()
  const { ask, answer } = setUp()
  ask(id, { with: "shadcn", names: ["https://ui.example.com/r/carousel.json"] })
  expect(store.get(id)).toMatchObject({ waitingFor: "owner", install: { state: "asked" } })
  expect(fs.existsSync(path.join(root, "asked"))).toBe(false)

  answer(id, true)
  await vi.waitFor(() => expect(store.get(id).install?.state).toBe("done"))
  expect(store.get(id).waitingFor).toBe("agent")
  expect(read("asked").trim()).toBe(
    "dlx shadcn@latest add https://ui.example.com/r/carousel.json --yes --overwrite",
  )
  expect(read("carousel.tsx")).toBe("new\n")
  expect(read("package.json")).toBe('{"new":1}\n')
  expect(read("button.tsx")).toBe("mine\n")
  expect(read("site.css")).toBe("a{}\n")
  expect(store.get(id).install?.output).toMatch(/Installed.*button.tsx was there.*b\{\}/s)
})

test("does nothing when the owner says no, and does not ask when told so", async () => {
  const refused = add()
  const { ask, answer } = setUp()
  ask(refused, { with: "packages", names: ["left-pad"] })
  answer(refused, false)
  expect(store.get(refused)).toMatchObject({ waitingFor: "agent", install: { state: "refused" } })
  expect(fs.existsSync(path.join(root, "asked"))).toBe(false)

  const id = add()
  setUp(true).ask(id, { with: "packages", names: ["left-pad"] })
  await vi.waitFor(() => expect(store.get(id).install?.state).toBe("done"))
  expect(read("asked").trim()).toBe("add left-pad")
})

test("goes on when the server restarts in the middle, and asks again when it stopped", async () => {
  const id = add()
  setUp(true).ask(id, { with: "packages", names: ["left-pad"] })
  const file = path.join(root, ".openotate/notes.json")
  await vi.waitFor(() => expect(fs.existsSync(path.join(root, "asked"))).toBe(true))
  const running = fs.readFileSync(file, "utf8")
  store = new NoteStore(file, () => {})
  let before: ReadonlyMap<string, string> = new Map()
  setUp(false, (site) => {
    before = site
  })
  expect(before.get("button.tsx")).toBe("mine\n")
  await vi.waitFor(() => expect(store.get(id).install?.state).toBe("done"))
  expect(store.get(id).waitingFor).toBe("agent")
  expect(read("asked").trim()).toBe("add left-pad")

  fs.writeFileSync(file, running)
  store = new NoteStore(file, () => {})
  setUp()
  expect(store.get(id)).toMatchObject({ waitingFor: "owner", install: { state: "asked" } })
})

test("takes names only", () => {
  const command = (kind: "packages" | "shadcn", ...names: string[]) =>
    installCommand(root, { with: kind, names })
  expect(command("packages", "@data-slot/carousel@^1.1.0", "zod")).toHaveLength(4)
  expect(command("shadcn", "button", "@acme/card")).toContain("@acme/card")
  const carousel = () => installCommand(root, { with: "bejamas", names: ["carousel"] }).join(" ")
  expect(carousel()).toContain("shadcn@latest add https://ui.bejamas.com/r/carousel.json")
  write("components.json", '{ "style": "bejamas-juno" }')
  expect(carousel()).toContain("bejamas@latest add carousel")
  for (const name of ["-g", "--config=x", "a b", "a;b", "$(x)", "../x", "http://a.b/c", ""]) {
    expect(() => command("packages", name)).toThrow("names only")
    expect(() => command("shadcn", name)).toThrow("names only")
  }
  expect(() => command("packages", "https://a.b/c.tgz")).toThrow("names only")
  expect(() => command("shadcn", "https://a.b/c?d=1&e")).toThrow("names only")
})
