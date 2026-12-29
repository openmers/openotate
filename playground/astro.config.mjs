import mdx from "@astrojs/mdx"
import react from "@astrojs/react"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "astro/config"
import openotate from "openotate"

export default defineConfig({
  integrations: [mdx(), react(), openotate()],
  vite: { plugins: [tailwindcss()] },
})
