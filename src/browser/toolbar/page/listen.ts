/** Makes a function that listens to the whole page, before the page itself, until the signal. */
export const listen =
  (signal: AbortSignal) =>
  <K extends keyof WindowEventMap>(types: K[], handle: (event: WindowEventMap[K]) => void) => {
    for (const type of types) window.addEventListener(type, handle, { capture: true, signal })
  }
