import path from "node:path"
import { normalizePath, type Plugin } from "vite"
import { stamp } from "./stamp.ts"

/** Runs {@link stamp} on the site's own files, before Astro and React compile them. */
export function stampPlugin(root: string): Plugin {
  const stampFile = (code: string, file: string) =>
    stamp(code, normalizePath(path.relative(root, file)))
  return {
    name: "openotate:stamp",
    enforce: "pre",
    apply: "serve",
    transform: {
      // Astro's plugin is a "pre" plugin too, and comes first in the list.
      order: "pre",
      // An `.astro` file with a query is one of its styles or scripts, not its markup.
      filter: { id: { include: /\.(astro$|[jt]sx(\?|$))/, exclude: /\/node_modules\// } },
      handler(code, id) {
        const [file = id] = id.split("?")
        return stampFile(code, file)
      },
    },
    handleHotUpdate: {
      order: "pre",
      // Astro compares the file with the code it compiled, to update only the CSS when only a style
      // changed. That code has the marks, so the file it reads needs them as well.
      handler(context) {
        if (!context.file.endsWith(".astro")) return
        const { read } = context
        context.read = async () => {
          const code = await read()
          return stampFile(code, context.file)?.code ?? code
        }
      },
    },
  }
}
