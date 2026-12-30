import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import type { AstroIntegration } from "astro"
import { ChangeLog } from "./node/changes/ChangeLog.ts"
import { recordAgent } from "./node/changes/recordAgent.ts"
import { claudeWorker } from "./node/claude/claudeWorker.ts"
import { connectToolbar } from "./node/connectToolbar.ts"
import { detailsReader } from "./node/describe/detailsReader.ts"
import { editText } from "./node/edit/editText.ts"
import { showFile } from "./node/files/showFile.ts"
import { listFiles, readSite } from "./node/files/siteFiles.ts"
import { followCode } from "./node/follow/followCode.ts"
import { installer } from "./node/install/installer.ts"
import { keepToolbar } from "./node/keepToolbar.ts"
import { isLoopback } from "./node/mcp/isLocalRequest.ts"
import { mcpMiddleware } from "./node/mcp/mcpMiddleware.ts"
import { copyOrRemove } from "./node/move/copyOrRemove.ts"
import { moveElement } from "./node/move/moveElement.ts"
import { openFile } from "./node/openFile.ts"
import { checkOptions, setupOf } from "./node/setup/readOptions.ts"
import { stampPlugin } from "./node/stampPlugin.ts"
import { NoteStore } from "./node/store/NoteStore.ts"
import { editVariable, themeVariables } from "./node/theme/themeVariables.ts"
import { mcpPath } from "./shared/protocol.ts"
import type { Options } from "./shared/setup.ts"

export type { EditorPanel, EditorSite, Options } from "./shared/setup.ts"

const icon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14l4-4h4"/><path d="m13 13 8 3-3.5 1.5L16 21z"/></svg>`

const urlOf = (port: number) => `http://localhost:${port}${mcpPath}`

const contentConfig = /(^|\/)content(\.config|\/config)\.[cm]?[jt]s$/

/**
 * Lets you leave notes on elements of the dev site and gives them to a coding agent over MCP, with
 * the source line of each element. Adds nothing to a build.
 */
export default function openotate(options: Options = {}): AstroIntegration {
  const checked = checkOptions(options)
  let root = ""
  let srcDir = ""
  let outDir = ""
  return {
    name: "openotate",
    hooks: {
      "astro:config:setup": ({ addDevToolbarApp, command, config, updateConfig }) => {
        if (command !== "dev") return
        root = fileURLToPath(config.root)
        srcDir = fileURLToPath(config.srcDir)
        outDir = fileURLToPath(config.outDir)
        addDevToolbarApp({
          id: "openotate",
          name: "Openotate",
          icon,
          entrypoint: new URL("./toolbar.mjs", import.meta.url),
        })
        updateConfig({
          vite: {
            plugins: [stampPlugin(root)],
            // Found only when the toolbar opens, these would reload the page the first time.
            optimizeDeps: { include: ["react", "react/jsx-runtime", "react-dom/client"] },
          },
        })
      },
      "astro:server:setup": ({ server, toolbar, logger, refreshContent }) => {
        const store = new NoteStore(path.join(root, ".openotate/notes.json"), (message) =>
          logger.warn(message),
        )
        followCode(root, store, server.watcher, path.join(root, ".openotate/code.json"))
        const log = new ChangeLog(root, path.join(root, ".openotate/changes.json"))
        log.onChange(({ files }) => {
          if (!files.some(({ file }) => contentConfig.test(file))) return
          // Between a change of the schema and of the entries they do not fit, and Astro then has no
          // content at all until it is told to look again.
          // shortcut: Astro ignores this while it still reads the schema and does not say so; wait
          // for that instead of a second, once an integration can.
          setTimeout(() => {
            refreshContent?.({}).catch((error) => logger.warn(String(error)))
          }, 1000).unref()
        })
        const agent = recordAgent(store, log, () => readSite(root, outDir))
        const worker = claudeWorker(root, store, path.join(root, ".openotate/settings.json"))
        const installs = installer(
          root,
          store,
          () => readSite(root, outDir),
          worker.checkLocal,
          () => worker.state().installs,
          agent.startFrom,
        )
        worker.onChange(() => {
          if (!worker.state().working) agent.record()
        })
        const { httpServer } = server
        // Not in `astro:server:start`, which does not run when Astro restarts its server.
        httpServer?.once("listening", () => {
          const address = httpServer.address()
          if (!address || typeof address === "string") return
          worker.connect(urlOf(address.port), isLoopback(address.address))
        })
        httpServer?.once("close", worker.stop)
        const writeAsOwner = (file: string, before: string, after: string) => {
          fs.writeFileSync(path.join(root, file), after)
          log.add("owner", null, new Map([[file, before]]), new Map([[file, after]]))
        }
        connectToolbar(
          toolbar,
          store,
          detailsReader(root, srcDir, (message) => logger.warn(message)),
          (source) => openFile(root, source),
          (edit) => agent.asOwner(() => editText(root, srcDir, edit, writeAsOwner)),
          (move) => agent.asOwner(() => moveElement(root, srcDir, move, writeAsOwner)),
          (action) => agent.asOwner(() => copyOrRemove(root, srcDir, action, writeAsOwner)),
          worker,
          installs,
          log,
          (id) => agent.asOwner(() => log.undo(id)),
          setupOf(checked, root, server.config.base),
          {
            list: () => listFiles(root, outDir),
            show: (file) => showFile(root, outDir, file),
          },
          {
            read: () => themeVariables(root, srcDir),
            edit: (edit) => agent.asOwner(() => editVariable(root, srcDir, edit, writeAsOwner)),
          },
        )
        server.middlewares.use(keepToolbar(server))
        server.middlewares.use(
          mcpPath,
          mcpMiddleware(store, installs, (error) => logger.error(String(error))),
        )
      },
      "astro:server:start": ({ address, logger }) => {
        const url = urlOf(address.port)
        logger.info(`Agents connect at ${url}`)
        logger.info(`Claude Code: claude mcp add --transport http openotate ${url}`)
      },
    },
  }
}
