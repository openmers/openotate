import { expect, test } from "vitest"
import { isLocalRequest } from "./isLocalRequest.ts"

const from = (remoteAddress: string, host: string, origin?: string) =>
  isLocalRequest({ headers: { host, origin }, socket: { remoteAddress } })

test.each([
  ["127.0.0.1", "localhost:4321"],
  ["::ffff:127.0.0.1", "127.0.0.1:4321"],
  ["::1", "[::1]:4321"],
])("accepts an agent on this computer (%s, %s)", (address, host) => {
  expect(from(address, host)).toBe(true)
})

test("refuses another computer", () => {
  expect(from("192.168.1.20", "localhost:4321")).toBe(false)
})

test("refuses a page of another site", () => {
  expect(from("127.0.0.1", "localhost:4321", "https://evil.example")).toBe(false)
})

test("refuses a name that was pointed at this computer", () => {
  expect(from("127.0.0.1", "evil.example:4321", "http://evil.example:4321")).toBe(false)
})
