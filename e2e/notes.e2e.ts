import { test } from "@e2e-dev/web"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js"
import { expect } from "e2e"

type Listed = { id: string; comment: string; scope: string; sources: string[] }

test("a note goes to the agent and comes back for review", async ({ app, browser, screen }) => {
  await app.open("/")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("button", { name: /^island/ }).click()
  await screen.getByRole("textbox", { name: "What should change here?" }).fill("Make it blue")
  await screen.getByRole("radio", { name: "Every button" }).check()
  await screen.getByRole("button", { name: "Add note" }).click()
  await expect(screen.getByRole("button", { name: "Note 1, Open: Make it blue" })).toBeVisible()
  // The click chose the button; it must not have pressed it.
  await expect(screen.getByRole("button", { name: /^island/ })).toHaveText("island 0")

  const agent = new Client({ name: "e2e", version: "1" })
  const url = new URL("/__openotate/mcp", await browser.evaluate(() => location.href))
  await agent.connect(new StreamableHTTPClientTransport(url))
  const call = async (name: string, args: Record<string, unknown>) => {
    const { content } = await agent.callTool({ name, arguments: args })
    return JSON.parse((content as [{ text: string }])[0].text)
  }
  const notes: Listed[] = await call("list", {})
  const note = notes.find(({ comment }) => comment === "Make it blue")
  expect(note?.sources[0]).toMatch(/^src\/components\/Counter\.tsx:7:/)

  expect(note?.scope).toBe("component")
  expect((await call("get", { id: note?.id })).targets).toMatchObject([
    {
      component: { slot: "button", variant: "outline", size: "default" },
      componentFile: "src/components/ui/button.tsx",
      island: { component: "/src/components/Counter.tsx", directive: "load" },
      tailwind: { tokens: { "--primary": "oklch(0.205 0 0)", "--radius": "0.625rem" } },
    },
  ])

  await call("acknowledge", { id: note?.id })
  await expect(screen.getByRole("button", { name: /^Note 1, In progress/ })).toBeVisible()
  await call("ask", { id: note?.id, text: "Which blue?" })
  await expect(screen.getByRole("button", { name: /^Note 1, Needs your answer/ })).toBeVisible()
  const card = screen.getByRole("listitem").filter({ hasText: "Make it blue" })
  await card.getByRole("button", { name: "Reply" }).click()
  await card.getByRole("textbox", { name: "Reply to the agent" }).fill("Navy")
  await card.getByRole("button", { name: "Reply" }).click()
  await expect(screen.getByRole("button", { name: /^Note 1, In progress/ })).toBeVisible()
  await call("feedback", { id: note?.id, text: "It is blue now" })
  await expect(screen.getByText(/It is blue now/)).toBeVisible()
  await agent.close()

  await card.getByRole("button", { name: "Resolve" }).click()
  await expect(screen.getByRole("button", { name: /^Note 1, Resolved/ })).toBeVisible()
  await app.screenshot("resolved")
})

test("the toolbar works on a page without React", async ({ app, screen }) => {
  await app.open("/style")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("heading", { name: "Styled" }).click()
  await expect(screen.getByRole("region", { name: "New note" })).toContainText(
    "src/pages/style.astro:11:5",
  )
})
