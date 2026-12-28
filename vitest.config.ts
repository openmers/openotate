import { defineConfig } from "vitest/config"

// Unit tests sit next to the file they cover. Browser tests are in e2e/ and run with `pnpm test:e2e`.
export default defineConfig({ test: { include: ["src/**/*.test.ts"] } })
