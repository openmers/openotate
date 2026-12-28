import { execFileSync } from "node:child_process"

const id = "openotate:toolbar-styles"

/**
 * Compiles the toolbar's Tailwind CSS into a string the bundle can put in its shadow root.
 *
 * Browsers ignore `@property` inside a shadow root, so its initial values become plain declarations.
 */
export const toolbarCss = {
  name: "openotate:toolbar-css",
  resolveId: (source: string) => (source === id ? `\0${id}` : undefined),
  load(source: string) {
    if (source !== `\0${id}`) return
    const css = execFileSync(
      "tailwindcss",
      ["--input", "src/browser/toolbar/toolbar.css", "--minify", "--silent"],
      { encoding: "utf8" },
    )
    const initial = [...css.matchAll(/@property (--[\w-]+)\{([^}]*)\}/g)].map(
      ([, name, body = ""]) => `${name}:${/initial-value:([^;}]*)/.exec(body)?.[1] ?? "initial"};`,
    )
    const defaults = `@layer base{*,::before,::after{${initial.join("")}}}`
    return `export default ${JSON.stringify(css + defaults)}`
  },
}
