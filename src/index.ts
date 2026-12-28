import { fileURLToPath } from "node:url"
import type { AstroIntegration } from "astro"
import { keepAstroSource } from "./browser/keepAstroSource.ts"
import { stampJsxPlugin } from "./node/stampJsxPlugin.ts"

/** Marks every element of the dev site with the source line that wrote it. Adds nothing to a build. */
export default function openotate(): AstroIntegration {
  return {
    name: "openotate",
    hooks: {
      "astro:config:setup": ({ command, config, injectScript, updateConfig }) => {
        if (command !== "dev") return
        const root = fileURLToPath(config.root)
        updateConfig({ vite: { plugins: [stampJsxPlugin(root)] } })
        injectScript("head-inline", `(${keepAstroSource})(${JSON.stringify(root)})`)
      },
    },
  }
}
