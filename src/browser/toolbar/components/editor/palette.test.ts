import { expect, test } from "vitest"
import { ownComponents } from "./palette.ts"

test("lists the components of the site without the parts of a library", () => {
  const files = [
    "src/components/site/Hero.astro",
    "src/components/Faq.tsx",
    "src/components/Faq.test.tsx",
    "src/components/Tabs/index.tsx",
    "src/components/i18n.ts",
    "src/components/ui/button.tsx",
    "src/components/ui/carousel/CarouselSlide.astro",
    "src/components/ui/price-tag.tsx",
    "src/pages/index.astro",
  ]
  expect(ownComponents(files)).toEqual([
    { name: "Faq", file: "src/components/Faq.tsx" },
    { name: "Hero", file: "src/components/site/Hero.astro" },
    { name: "price-tag", file: "src/components/ui/price-tag.tsx" },
    { name: "Tabs", file: "src/components/Tabs/index.tsx" },
  ])
})
