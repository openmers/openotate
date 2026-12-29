/** How a text is written in a kind of file: `read` gives what the page shows, `write` the code. */
const entities: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
  copy: "©",
  reg: "®",
  trade: "™",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  middot: "·",
  bull: "•",
  times: "×",
  rarr: "→",
  larr: "←",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
}

/** Joins lines and spaces as the browser does; a non-breaking space stays. */
export const collapse = (text: string): string => text.replace(/[ \t\r\n\f]+/g, " ").trim()

/** An entity that is not known stays as it is, so its text is not found instead of found wrong. */
export const readMarkup = (code: string): string =>
  code.replace(/&(?:#x([\da-f]{1,5})|#(\d{1,6})|(\w+));/gi, (all, hex, decimal, name) =>
    name
      ? (entities[name] ?? all)
      : String.fromCodePoint(hex ? Number.parseInt(hex, 16) : Number(decimal)),
  )

const inMarkup: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  "{": "&#123;",
  "}": "&#125;",
  "\u00a0": "&nbsp;",
}
export const writeMarkup = (text: string): string =>
  text.replace(/[&<>{}\u00a0]/g, (letter) => inMarkup[letter] ?? letter)

/** Astro hands `&quot;` to a component as it stands, so a text with such letters is an expression. */
export const writeAttribute = (text: string, quote: string): string =>
  /["'&{}\\]/.test(text) ? `{${JSON.stringify(text)}}` : quote + text + quote

/** A string or a template of JavaScript, in the quotes it already has. */
export const writeString = (text: string, quote: string): string =>
  quote +
  text
    .replaceAll("\\", "\\\\")
    .replaceAll(quote, `\\${quote}`)
    .replaceAll("${", quote === "`" ? "\\${" : "${") +
  quote

/** Also keeps the start of a text from turning into a list, a heading or a quote. */
export const writeMarkdown = (text: string): string =>
  text
    .replace(/[\\`*_[\]<>{}|]/g, "\\$&")
    .replace(/^[-+#]/, "\\$&")
    .replace(/^(\d+)([.)])/, "$1\\$2")

/** Markdown shows these for the simpler signs people type. */
const typeset: [shown: RegExp, written: string][] = [
  [/['‘’]/, "['‘’]"],
  [/["“”]/, '["“”]'],
  [/[–—]/, "(?:[–—]|---?)"],
  [/…/, "(?:…|\\.\\.\\.)"],
  [/\s/, "\\s+"],
  // A sign may be written with a backslash, as `writeMarkdown` does.
  [/[!-/:-@[-`{-~]/, "\\\\?\\$&"],
]

/** Finds a text in Markdown, which may be over more than one line. */
export const markdownPattern = (text: string): string =>
  [...text]
    .map((letter) => {
      const [sign, written] = typeset.find(([shown]) => shown.test(letter)) ?? []
      return sign && written ? letter.replace(sign, written) : letter
    })
    .join("")
