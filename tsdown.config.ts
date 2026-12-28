import { defineConfig } from "tsdown"
import { toolbarCss } from "./scripts/toolbarCss.ts"

export default defineConfig([
  { entry: "src/index.ts", tsconfig: "tsconfig.build.json", dts: true, fixedExtension: false },
  {
    entry: { toolbar: "src/browser/toolbar/main.tsx" },
    platform: "browser",
    dts: false,
    clean: false,
    minify: true,
    plugins: [toolbarCss],
  },
])
