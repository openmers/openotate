/**
 * Copies Astro's own source marks to `data-ot-src` before the dev toolbar removes them.
 *
 * Runs as an inline script: it is sent to the page as text, so it can only use its arguments.
 */
export function keepAstroSource(root: string): void {
  const copy = () => {
    for (const element of document.querySelectorAll<HTMLElement>(
      "[data-astro-source-file]:not([data-ot-src])",
    )) {
      const { astroSourceFile = "", astroSourceLoc } = element.dataset
      const file = astroSourceFile.startsWith(root)
        ? astroSourceFile.slice(root.length)
        : astroSourceFile
      element.dataset.otSrc = `${file}:${astroSourceLoc}`
    }
  }
  new MutationObserver(copy).observe(document, { childList: true, subtree: true })
}
