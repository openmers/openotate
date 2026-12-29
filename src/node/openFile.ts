import fs from "node:fs"
import path from "node:path"
import launchEditor from "launch-editor"

/**
 * Opens `file:line:column` in the editor that runs on this computer.
 *
 * @returns a promise that only ever rejects: an editor that opened does not tell.
 */
export function openFile(root: string, source: string): Promise<never> {
  const file = source.replace(/:\d+:\d+$/, "")
  return new Promise((_, reject) => {
    if (!fs.existsSync(path.join(root, file))) throw new Error(`${file} is not there any more`)
    launchEditor(path.join(root, source), () =>
      reject(
        new Error(
          `Could not open ${file}. Start your editor first, or start the dev server with LAUNCH_EDITOR set to its command.`,
        ),
      ),
    )
  })
}
