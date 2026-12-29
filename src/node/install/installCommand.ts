import fs from "node:fs"
import path from "node:path"

export const installers = ["packages", "shadcn", "bejamas"] as const
export type InstallRequest = { with: (typeof installers)[number]; names: string[] }

const packageName = /^(@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*(@[\w^~][\w.-]*)?$/i
const component = /^(@[\w-]+\/)?[\w][\w-]*$|^https:\/\/[\w.-]+(:\d+)?(\/[\w.@-]+)+$/

const managers = {
  "pnpm-lock.yaml": { add: ["pnpm", "add"], run: ["pnpm", "dlx"] },
  "yarn.lock": { add: ["yarn", "add"], run: ["yarn", "dlx"] },
  "bun.lock": { add: ["bun", "add"], run: ["bunx"] },
  "bun.lockb": { add: ["bun", "add"], run: ["bunx"] },
  "package-lock.json": { add: ["npm", "install"], run: ["npx", "--yes"] },
}

/**
 * The only commands an agent can ask for. It gives names and no options, so a name cannot turn into
 * something else.
 *
 * @throws when a name is not one of a package or component.
 */
export function installCommand(root: string, request: InstallRequest): string[] {
  const allowed = request.with === "packages" ? packageName : component
  const wrong = request.names.find((name) => !allowed.test(name))
  if (wrong !== undefined || request.names.length === 0) {
    throw new Error(`Cannot install ${JSON.stringify(wrong ?? "")}: give names only, no options`)
  }
  const { add, run } = managerOf(root)
  if (request.with === "packages") return [...add, ...request.names]
  // Its own command only finds components for a site that was set up with it.
  const direct = request.with === "bejamas" && !/"style":\s*"bejamas/.test(readComponents(root))
  const names = direct
    ? request.names.map((name) => (name.includes(":") ? name : `${bejamas}/${name}.json`))
    : request.names
  const tool = direct ? "shadcn" : request.with
  return [...run, `${tool}@latest`, "add", ...names, "--yes", "--overwrite"]
}

const bejamas = "https://ui.bejamas.com/r"

function readComponents(root: string): string {
  const file = path.join(root, "components.json")
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : ""
}

function managerOf(root: string) {
  for (let folder = root; ; folder = path.dirname(folder)) {
    for (const [lock, manager] of Object.entries(managers)) {
      if (fs.existsSync(path.join(folder, lock))) return manager
    }
    if (folder === path.dirname(folder)) return managers["package-lock.json"]
  }
}
