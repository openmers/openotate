import { defineConfig } from "tsdown"
import { toolbarCss } from "./scripts/toolbarCss.ts"

export default defineConfig([
  { entry: "src/index.ts", tsconfig: "tsconfig.build.json", dts: true, fixedExtension: false },
  {
    entry: { toolbar: "src/browser/toolbar/main.tsx" },
    platform: "browser",
    // React's Vite plugin rewrites `.js` files outside node_modules, and that needs an island on the page.
    outExtensions: () => ({ js: ".mjs" }),
    dts: false,
    clean: false,
    minify: true,
    plugins: [toolbarCss],
    loader: { ".svg": "dataurl" },
  },
])
