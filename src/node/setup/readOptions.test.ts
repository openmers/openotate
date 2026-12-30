import { expect, test } from "vitest"
import { editorFor, matches } from "../../shared/setup.ts"
import { checkOptions, setupOf } from "./readOptions.ts"

test("an editor takes what it leaves out from the one for all pages", () => {
  const group = { title: "Email", files: "src/emails/**" }
  const setup = setupOf(
    checkOptions({
      components: "bejamas",
      clicks: ["note", "text"],
      panels: [{ name: "Templates", entrypoint: "./src/editor/templates.ts" }],
      editors: [
        {
          name: "Email",
          pages: "/emails/**",
          components: [group],
          side: ["components", "Templates"],
          topBar: false,
        },
      ],
    }),
    "/site",
    "/docs",
  )
  expect(editorFor(setup, "/emails/welcome/?a=1")).toEqual({
    name: "Email",
    pages: ["/emails/**"],
    sources: [group],
    library: null,
    side: ["components", "Templates"],
    topBar: null,
    clicks: ["note", "text"],
  })
  expect(editorFor(setup, "/")).toMatchObject({
    name: null,
    sources: ["site", "bejamas", "shadcn"],
    library: "bejamas",
    topBar: ["page", "clicks", "sizes"],
  })
  expect(editorFor(setup, "/")?.side.slice(-2)).toEqual(["Templates", "settings"])
  expect(setup.panels[0]?.address).toBe("/docs/src/editor/templates.ts")
})

test("a list with one library does not ask for one", () => {
  const library = (options: Parameters<typeof setupOf>[0]) =>
    setupOf(options, "/site", "/").editors[0]?.library
  expect(library({ components: ["site", "shadcn"] })).toBe("shadcn")
  expect(library({ components: ["bejamas", "shadcn"] })).toBe(null)
  expect(library({})).toBe(null)
})

test("panels of packages and outside the site have an address", () => {
  const address = (entrypoint: string) =>
    setupOf({ panels: [{ name: "a", entrypoint }] }, "/work/site", "/").panels[0]?.address
  expect(address("my-panels/email")).toBe("/@id/my-panels/email")
  expect(address("../shared/panel.ts")).toBe("/@fs/work/shared/panel.ts")
})

test("says what is wrong in the options", () => {
  expect(() => checkOptions({ side: ["layer"] })).toThrow('There is no "layer"')
  expect(() => checkOptions({ panels: [{ name: "notes", entrypoint: "./a.ts" }] })).toThrow(
    "Two parts have one name",
  )
  expect(() => checkOptions({ topbar: false } as object)).toThrow("topbar")
})

test("patterns match whole paths", () => {
  expect(matches("/emails/**", "/emails")).toBe(true)
  expect(matches("/emails/**", "/emails/a/b")).toBe(true)
  expect(matches("/emails/**", "/emails-old")).toBe(false)
  expect(matches("/*/emails", "/en/emails")).toBe(true)
  expect(matches("/*/emails", "/a/b/emails")).toBe(false)
  expect(matches("src/**/*.astro", "src/a.astro")).toBe(true)
  expect(matches("src/[locale]/*.astro", "src/[locale]/a.astro")).toBe(true)
})
