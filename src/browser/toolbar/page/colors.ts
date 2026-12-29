/** The color as the browser shows it, as `#rrggbb` and how solid it is from 0 to 1. */
export function readColor(value: string): { hex: string; alpha: number } | null {
  const probe = document.createElement("span")
  probe.style.color = value
  if (!probe.style.color) return null
  document.body.append(probe)
  const { color } = getComputedStyle(probe)
  probe.remove()
  const context = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true })
  if (!context) return null
  context.fillStyle = color
  context.fillRect(0, 0, 1, 1)
  const [red = 0, green = 0, blue = 0, alpha = 0] = context.getImageData(0, 0, 1, 1).data
  const hex = [red, green, blue].map((part) => part.toString(16).padStart(2, "0")).join("")
  return { hex: `#${hex}`, alpha: alpha / 255 }
}

/** A picked `#rrggbb` written the way the theme had the color, as solid as it was. */
export function writeColor(hex: string, before: string): string {
  const [, alpha] = /\/\s*([\d.]+%?)\s*\)$/.exec(before) ?? []
  if (!before.startsWith("oklch(")) {
    return alpha ? `rgb(from ${hex} r g b / ${alpha})` : hex
  }
  const probe = document.createElement("span")
  probe.style.color = `oklch(from ${hex} l c h)`
  document.body.append(probe)
  const { color } = getComputedStyle(probe)
  probe.remove()
  const [light = 0, chroma = 0, hue = 0] = (color.match(/[\d.]+(e-\d+)?/g) ?? []).map(Number)
  // A gray has no hue; what is left of one is rounding.
  const gray = chroma < 0.0005
  const parts = [round(light, 3), gray ? 0 : round(chroma, 3), gray ? 0 : round(hue, 1)]
  return `oklch(${parts.join(" ")}${alpha ? ` / ${alpha}` : ""})`
}

const round = (value: number, digits: number) => Number(value.toFixed(digits))
