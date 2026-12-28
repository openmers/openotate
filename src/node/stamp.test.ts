import { expect, test } from "vitest"
import { stampJsx } from "./stampJsx.ts"

const stamp = (code: string) => stampJsx(code, "src/a.tsx")?.code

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
