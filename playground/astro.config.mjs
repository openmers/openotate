import mdx from "@astrojs/mdx"
import react from "@astrojs/react"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "astro/config"
import openotate from "openotate"

export default defineConfig({
  integrations: [
    mdx(),
    react(),
    openotate({
      panels: [{ name: "Templates", entrypoint: "./src/editor/templates.tsx" }],
      editors: [
        {
          name: "Email",
          pages: "/email",
          components: [
            {
              title: "Email parts",
              files: "src/components/email/**",
              items: [
                {
                  name: "Button",
                  from: "@react-email/components",
                  page: "https://react.email/docs/components/button",
                },
              ],
            },
          ],
          side: ["components", "Templates", "notes"],
          topBar: false,
          clicks: ["note"],
        },
      ],
    }),
  ],
  vite: { plugins: [tailwindcss()] },
})
