const key = "openotate:scroll"

/** Puts the site back where it was after a change of the code: a reload in a frame starts at the top. */
export function keepScroll(): void {
  const [navigation] = performance.getEntriesByType("navigation")
  const top = Number(sessionStorage.getItem(key))
  if (navigation instanceof PerformanceNavigationTiming && navigation.type === "reload") {
    if (scrollY === 0) scrollTo({ top, behavior: "instant" })
  }
  addEventListener("pagehide", () => sessionStorage.setItem(key, String(scrollY)))
}
