import type { Note } from "../../shared/note.ts"

const longest = 40_000

/**
 * Reads a page of a site the owner gave a link to in the note, as text. Others are refused: what an
 * agent reads must not make it send something of the site elsewhere.
 */
export async function readPage(note: Note, address: string): Promise<string> {
  const allowed = hostsIn(note)
  let url = new URL(address)
  for (let redirects = 0; redirects < 5; redirects++) {
    if (!/^https?:$/.test(url.protocol) || !allowed.has(withoutWww(url.host))) {
      throw new Error(`Only pages of sites the owner linked in the note, not ${url.host}`)
    }
    const response = await fetch(url, {
      redirect: "manual",
      headers: { accept: "text/markdown, text/plain;q=0.9, */*;q=0.8" },
      signal: AbortSignal.timeout(20_000),
    })
    const next = response.headers.get("location")
    if (response.status >= 300 && response.status < 400 && next) {
      url = new URL(next, url)
      continue
    }
    if (!response.ok) throw new Error(`${url} answered ${response.status}`)
    const body = await response.text()
    const isHtml = response.headers.get("content-type")?.includes("html")
    return (isHtml ? textOf(body) : body).slice(0, longest)
  }
  throw new Error(`${address} redirects too often`)
}

const withoutWww = (host: string) => host.toLowerCase().replace(/^www\./, "")

function hostsIn({ comment, thread }: Note): Set<string> {
  const texts = [comment, ...thread.filter(({ from }) => from === "owner").map(({ text }) => text)]
  return new Set(
    texts.flatMap((text) =>
      [...text.matchAll(/https?:\/\/([a-z0-9.-]+(?::\d+)?)/gi)].map(([, host = ""]) =>
        withoutWww(host.replace(/\.$/, "")),
      ),
    ),
  )
}

function textOf(html: string): string {
  const signs: Record<string, string> = { lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " }
  return html
    .replace(/<(script|style|svg|head)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, "")
    .replace(/<\/?(p|div|li|tr|h\d|pre|br|section|article|code-block)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(lt|gt|quot|#39|nbsp);/g, (_, sign: string) => signs[sign] ?? "")
    .replaceAll("&amp;", "&")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim()
}
