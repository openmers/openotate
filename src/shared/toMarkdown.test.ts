import { expect, test } from "vitest"
import type { Note } from "./note.ts"
import { toMarkdown } from "./toMarkdown.ts"

test("writes what an agent needs to find the element", () => {
  const note = {
    page: "/",
    viewport: "1280x720",
    comment: "Make it blue\nand wider",
    scope: "component",
    selectedText: "Save",
    targets: [
      {
        tag: "button",
        source: "src/pages/index.astro:19:7",
        componentFile: "src/components/ui/button.tsx",
      },
    ],
    thread: [{ from: "agent", text: "Which blue?", at: "now" }],
  } as Note
  expect(toMarkdown([note])).toBe(`1. Make it blue
   and wider
   - \`<button>\` in \`src/pages/index.astro:19:7\`
   - Change the component for every use: \`src/components/ui/button.tsx\`
   - Selected text: "Save"
   - Page: / (1280x720)
   - Agent: Which blue?`)
})
