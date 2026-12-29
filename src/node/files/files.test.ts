import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, expect, test } from "vitest"
import { showFile } from "./showFile.ts"
import { listFiles } from "./siteFiles.ts"

let root: string
const out = () => path.join(root, "dist")
const write = (file: string, code: string) => {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
  fs.writeFileSync(path.join(root, file), code)
}
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "openotate-"))
  write("src/pages/[...slug].astro", "---\nconst a = 1\n---\n<p>{a}</p>\n")
  write(".gitignore", "dist\n")
})
afterEach(() => fs.rmSync(root, { recursive: true }))

test("lists the files of the site, not packages, the build or secrets", () => {
  for (const file of ["node_modules/a/a.js", "dist/a.html", ".git/config", ".env", ".env.local"])
    write(file, "x")
  expect(listFiles(root, out()).sort()).toEqual([".gitignore", "src/pages/[...slug].astro"])
})

test("colors a file and shows its HTML as text", async () => {
  const { html, lines } = await showFile(root, out(), "src/pages/[...slug].astro")
  expect(lines).toBe(5)
  expect(html).toMatch(/<span style="color:#\w+">const<\/span>/)
  expect(html).not.toContain("<p>")
})

test("shows no picture, no secret and nothing outside the site", async () => {
  write("a.png", "\0")
  write(".env", "KEY=1")
  expect(await showFile(root, out(), "a.png")).toMatchObject({ html: null })
  await expect(showFile(root, out(), ".env")).rejects.toThrow("not there")
  await expect(showFile(root, out(), "../../etc/passwd")).rejects.toThrow("not there")
})
