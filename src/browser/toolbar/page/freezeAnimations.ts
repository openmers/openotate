import { isToolbar } from "./pageElement.ts"

/**
 * Stops CSS and Web Animations and videos where they are, so an element in motion can be picked.
 * What the page draws itself frame by frame goes on.
 *
 * @returns a function that lets them continue.
 */
export function freezeAnimations(): () => void {
  const animations = document.getAnimations().filter(({ playState, effect }) => {
    const target = effect instanceof KeyframeEffect ? effect.target : null
    return playState === "running" && !isToolbar(target)
  })
  const videos = [...document.querySelectorAll("video")].filter((video) => !video.paused)
  for (const moving of [...animations, ...videos]) moving.pause()

  // For animations that start later.
  const style = document.createElement("style")
  style.textContent = "*, ::before, ::after { animation-play-state: paused !important }"
  document.head.append(style)

  return () => {
    style.remove()
    for (const animation of animations) animation.play()
    // A video the page removed meanwhile cannot play, and that is fine.
    for (const video of videos) video.play().catch(() => {})
  }
}
