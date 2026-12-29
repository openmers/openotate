import { expect, test } from "vitest"
import { movedPlaces } from "./movedPlaces.ts"

const page = (...lines: string[]) => ["---", "---", "<div>", ...lines, "</div>"].join("\n")
const moved = (before: string, after: string) => {
  const places = movedPlaces("a.astro", before, after)
  return places && Object.fromEntries(places)
}

test("follows elements when lines are added, and one that is replaced in the same edit", () => {
  const before = page("<Button>Start</Button>", "<Button>How?</Button>")
  const after = `---\nimport "x"\n${page("<Button>Start</Button>", '<a href="tel:1">Call</a>').slice(4)}`
  expect(moved(before, after)).toEqual({ "3:1": "4:1", "4:1": "5:1", "5:1": "6:1" })
})

test("tells equal tags apart by their text when one is put before them", () => {
  const before = page("<p>One</p>", "<p>Two</p>")
  const after = page("<p>Zero</p>", "<p>One</p>", "<p>Two</p>")
  expect(moved(before, after)).toEqual({ "3:1": "3:1", "4:1": "5:1", "5:1": "6:1" })
})

test("follows an element that is moved past others", () => {
  const before = page("<p>One</p>", "<p>Two</p>", "<b>Three</b>")
  expect(moved(before, page("<p>Two</p>", "<b>Three</b>", "<p>One</p>"))).toEqual({
    "3:1": "3:1",
    "4:1": "6:1",
    "5:1": "4:1",
    "6:1": "5:1",
  })
})

test("leaves out an element that was taken out", () => {
  const before = page("<p>One</p>", "<p>Two</p>", "<b>Three</b>")
  expect(moved(before, page("<p>Two</p>", "<b>3</b>"))).toEqual({
    "3:1": "3:1",
    "5:1": "4:1",
    "6:1": "5:1",
  })
})

test("does not guess while the file does not parse", () => {
  expect(movedPlaces("a.tsx", "<p>One</p>", "<p>One</")).toBeNull()
})
