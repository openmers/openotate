import { expect, test } from "vitest"
import { stamp as stampFile } from "./stamp.ts"

const stamp = (code: string, file = "src/a.tsx") => stampFile(code, file)?.code

test("marks an element with the line and column it starts at", () => {
  expect(stamp("const a = (\n  <p>hi</p>\n)")).toBe(
    'const a = (\n  <p data-ot-src="src/a.tsx:2:3">hi</p>\n)',
  )
})

test("puts the mark before the props, so a spread of outer props wins", () => {
  expect(stamp("const a = <Comp size={1} {...props} />")).toBe(
    'const a = <Comp data-ot-src="src/a.tsx:1:11" size={1} {...props} />',
  )
})

test("marks a component that takes type arguments", () => {
  expect(stamp("const a = <List<string> items={[]} />")).toBe(
    'const a = <List<string> data-ot-src="src/a.tsx:1:11" items={[]} />',
  )
})

test("counts columns correctly after letters outside ASCII", () => {
  expect(stamp('const a = ["ığ😀", <b />]')).toBe(
    'const a = ["ığ😀", <b data-ot-src="src/a.tsx:1:20" />]',
  )
})

test("leaves fragments alone", () => {
  expect(stamp("const a = <><React.Fragment key={1} /></>")).toBeUndefined()
})

test("leaves a file that does not parse to the compiler", () => {
  expect(stamp("const a = <p>")).toBeUndefined()
})

test("marks elements and components of an .astro file, inside expressions too", () => {
  const code = '---\nconst a = "ğ😀"\n---\n<p>{[1].map(() => <Card />)}</p>'
  expect(stamp(code, "src/a.astro")).toBe(
    '---\nconst a = "ğ😀"\n---\n<p data-ot-src="src/a.astro:4:1">{[1].map(() => <Card data-ot-src="src/a.astro:4:19" />)}</p>',
  )
})

test("leaves scripts and styles of an .astro file alone, so Astro still processes them", () => {
  expect(stamp("<script>let a</script><style>p {}</style>", "src/a.astro")).toBeUndefined()
})
