import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import launchEditor from "launch-editor"

/**
 * Opens `file:line:column` in the editor that runs on this computer.
 *
 * @returns a promise that only ever rejects: an editor that opened does not tell.
 */
export function openFile(root: string, source: string): Promise<never> {
  const [, file = source, line = "1", column = "1"] = /^(.+?):(\d+):(\d+)$/.exec(source) ?? []
  const full = path.join(root, file)
  const chosen = process.env.LAUNCH_EDITOR
  return new Promise((_, reject) => {
    if (!fs.existsSync(full)) throw new Error(`${file} is not there any more`)
    const fail = () =>
      reject(
        new Error(
          `Could not open ${file}. Start your editor first, or start the dev server with LAUNCH_EDITOR set to its command.`,
        ),
      )
    // launch-editor does not know Kate: it would open the line and the column as files.
    const openInKate = (kate: string) =>
      launchEditor(full, `"${kate}" -l ${line} -c ${column}`, fail)

    if (chosen && /^(kate|kwrite)$/.test(path.basename(chosen))) openInKate(chosen)
    else
      launchEditor(`${full}:${line}:${column}`, () =>
        !chosen && kateRuns() ? openInKate("kate") : fail(),
      )
  })
}

function kateRuns(): boolean {
  try {
    return /^kate$/m.test(execFileSync("ps", ["x", "-o", "comm="], { encoding: "utf8" }))
  } catch {
    // No `ps`, as on Windows.
    return false
  }
}
