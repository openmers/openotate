import { expect, test } from "vitest"
import { pageTree } from "./pageTree.ts"

test("puts pages under the part of the address they are in, also when that is no page", () => {
  const leaf = (path: string, name: string, address = path) => ({ path, name, address, inside: [] })
  expect(pageTree(["/", "/blog-news", "/blog/", "/blog/tea/", "/en/blog/tea"])).toEqual([
    leaf("/", "/"),
    leaf("/blog-news", "blog-news"),
    { ...leaf("/blog", "blog", "/blog/"), inside: [leaf("/blog/tea", "tea", "/blog/tea/")] },
    {
      ...leaf("/en", "en"),
      address: null,
      inside: [
        { ...leaf("/en/blog", "blog"), address: null, inside: [leaf("/en/blog/tea", "tea")] },
      ],
    },
  ])
})
