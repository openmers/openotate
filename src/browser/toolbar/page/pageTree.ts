/** A part of an address; `address` is `null` when no page of its own is known there. */
export type PageNode = { path: string; name: string; address: string | null; inside: PageNode[] }

/** Puts pages under the page or the part of the address they are in. */
export function pageTree(pages: readonly string[]): PageNode[] {
  const top: PageNode[] = []
  for (const address of pages) {
    const names = address.split("/").filter(Boolean)
    if (names.length === 0) top.unshift({ path: "/", name: "/", address, inside: [] })
    let nodes = top
    names.forEach((name, index) => {
      const path = `/${names.slice(0, index + 1).join("/")}`
      let node = nodes.find((one) => one.path === path)
      if (!node) {
        node = { path, name, address: null, inside: [] }
        nodes.push(node)
      }
      if (index === names.length - 1) node.address = address
      nodes = node.inside
    })
  }
  return top
}
