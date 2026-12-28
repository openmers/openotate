import path from "node:path"
import { fileURLToPath } from "node:url"
import type { AstroIntegration } from "astro"
import { keepAstroSource } from "./browser/keepAstroSource.ts"
import { connectToolbar } from "./node/connectToolbar.ts"
import { mcpMiddleware } from "./node/mcp/mcpMiddleware.ts"
import { stampJsxPlugin } from "./node/stampJsxPlugin.ts"
import { NoteStore } from "./node/store/NoteStore.ts"
import { mcpPath } from "./shared/protocol.ts"

/**
 * Lets you leave notes on elements of the dev site and gives them to a coding agent over MCP, with
 * the source line of each element. Adds nothing to a build.
 */
export default function openotate(): AstroIntegration {
  let root = ""
  return {
    name: "openotate",
    hooks: {
      "astro:config:setup": ({ command, config, injectScript, updateConfig }) => {
        if (command !== "dev") return
        root = fileURLToPath(config.root)
        updateConfig({ vite: { plugins: [stampJsxPlugin(root)] } })
        injectScript("head-inline", `(${keepAstroSource})(${JSON.stringify(root)})`)
      },
      "astro:server:setup": ({ server, toolbar, logger }) => {
        const store = new NoteStore(path.join(root, ".openotate/notes.json"), (message) =>
          logger.warn(message),
        )
        connectToolbar(toolbar, store)
        server.middlewares.use(
          mcpPath,
          mcpMiddleware(store, (error) => logger.error(String(error))),
        )
      },
      "astro:server:start": ({ address, logger }) => {
        const url = `http://localhost:${address.port}${mcpPath}`
        logger.info(`Agents connect at ${url}`)
        logger.info(`Claude Code: claude mcp add --transport http openotate ${url}`)
      },
    },
  }
}
