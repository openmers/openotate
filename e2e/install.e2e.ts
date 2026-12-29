import { test } from "@e2e-dev/web"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js"
import { expect } from "e2e"

test("the owner sees what an agent wants to install and can say no", async ({
  app,
  browser,
  screen,
}) => {
  await app.open("/texts")
  await screen.getByRole("button", { name: "Openotate" }).click()
  await screen.getByRole("heading", { name: "Small" }).click()
  await screen.getByRole("textbox", { name: "What should change here?" }).fill("Add an icon")
  await screen.getByRole("button", { name: "Add note" }).click()
  const card = screen.getByRole("listitem").filter({ hasText: "Add an icon" })
  await expect(card).toBeVisible()

  const agent = new Client({ name: "e2e", version: "1" })
  const url = new URL("/__openotate/mcp", await browser.evaluate(() => location.href))
  await agent.connect(new StreamableHTTPClientTransport(url))
  const call = async (name: string, args: Record<string, unknown>) => {
    const { content } = await agent.callTool({ name, arguments: args })
    return JSON.parse((content as [{ text: string }])[0].text)
  }
  const notes: { id: string; comment: string }[] = await call("list", {})
  const id = notes.find(({ comment }) => comment === "Add an icon")?.id
  await call("install", { id, with: "packages", names: ["no-such-package-openotate"] })

  await expect(card).toContainText("Install this?")
  await expect(card).toContainText("add no-such-package-openotate")
  await card.getByRole("button", { name: "No", exact: true }).click()
  await expect(card).toContainText("Not installed")
  expect(await call("get", { id })).toMatchObject({
    waitingFor: "agent",
    install: { state: "refused" },
  })
  await agent.close()
})
