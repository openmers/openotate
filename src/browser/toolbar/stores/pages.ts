import { computed } from "nanostores"
import { $files } from "./files.ts"
import { sharedAtom } from "./shared.ts"

/** Pages the visited pages link to: a route such as `[slug].astro` does not say which it has. */
const $linked = sharedAtom<string[]>("linked", [])

const withoutSlash = (page: string) => page.replace(/(.)\/$/, "$1")

/** All pages known, by address. */
export const $pages = computed([$linked, $files], (linked, files) => {
  const routes = files.flatMap((file) => {
    const [, route] = /^src\/pages\/(.+)\.(?:astro|mdx?|html)$/.exec(file) ?? []
    if (!route || /\[|(^|\/)_|^(404|500)$/.test(route)) return []
    return [`/${route.replace(/(^|\/)index$/, "")}`]
  })
  // As it is in a link first: that has the slash at the end that the site wants.
  const pages = new Map([...routes, ...linked].map((page) => [withoutSlash(page), page]))
  return [...pages.values()].sort()
})

/** Remembers this page and those it links to. */
export function rememberPages(): void {
  const links = [...document.querySelectorAll<HTMLAnchorElement>("a[href]")]
    .filter((link) => link.origin === location.origin && !/\.(?!html$)\w+$/.test(link.pathname))
    .map((link) => link.pathname)
  $linked.set([...new Set([...$linked.get(), location.pathname, ...links])])
}
