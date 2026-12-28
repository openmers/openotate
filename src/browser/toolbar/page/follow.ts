/**
 * Calls `place` with the element's box on every frame, so what is drawn over the page keeps up with
 * scrolling, layout changes and animations. `null` means the element is not on the page.
 *
 * @returns a function that stops it.
 */
export function follow(
  find: () => Element | null,
  place: (box: DOMRect | null) => void,
): () => void {
  let frame = 0
  const tick = () => {
    place(find()?.getBoundingClientRect() ?? null)
    frame = requestAnimationFrame(tick)
  }
  tick()
  return () => cancelAnimationFrame(frame)
}
