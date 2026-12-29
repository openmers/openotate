import { rmSync } from "node:fs"
import { web } from "@e2e-dev/web"
import type { E2EConfig } from "e2e"

// Notes of an earlier run would show up in the tests.
rmSync("playground/.openotate", { recursive: true, force: true })

// No agent steps, so no model or API key. Port 0 gives every run its own playground.
export default {
  tests: "e2e/**/*.e2e.ts",
  targets: [
    {
      engine: web(),
      app: {
        url: "http://127.0.0.1:0",
        command: {
          executable: "pnpm",
          args: ["--filter", "playground", "dev", "--host", "127.0.0.1", "--port", "{port}"],
          // Astro sends the server to the background when a coding agent starts it; the runner needs it here.
          // No editor may open during the tests.
          env: { ASTRO_DEV_BACKGROUND: "0", LAUNCH_EDITOR: "no-such-editor" },
          log: ".e2e/logs/app.log",
        },
      },
    },
  ],
} satisfies E2EConfig
