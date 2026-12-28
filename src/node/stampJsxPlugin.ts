import path from "node:path"
import { normalizePath, type Plugin } from "vite"
import { stampJsx } from "./stampJsx.ts"

/** Runs {@link stampJsx} on the project's own files, before React compiles them. */
export function stampJsxPlugin(root: string): Plugin {
  return {
    name: "openotate:stamp-jsx",
    enforce: "pre",
    apply: "serve",
    transform: {
      filter: { id: { include: /\.[jt]sx(\?|$)/, exclude: /\/node_modules\// } },
      handler(code, id) {
        const [file = id] = id.split("?")
        return stampJsx(code, normalizePath(path.relative(root, file)))
      },
    },
  }
}
