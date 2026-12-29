import type { ThemeVariable } from "../../../shared/theme.ts"

type Value = ThemeVariable["values"][number]

/** The value that counts on the page as it is now: a dark theme has another one than a light one. */
export function countingValue(values: Value[], site: Window): Value | undefined {
  const page = site.document.documentElement
  return values.findLast(({ block }) => {
    const [, media] = /@media\s*(.+?)\s*(?=:root|html|\.|\[|$)/.exec(block) ?? []
    if (media && !site.matchMedia(media).matches) return false
    const selector = block.replace(/@(media|layer|supports)[^:.[]*(\([^)]*\)\s*)*/g, "").trim()
    if (selector.startsWith("@theme")) return true
    try {
      return page.matches(selector)
    } catch {
      return false
    }
  })
}

/** Shows a value on the page before it is in the code. */
export function previewVariable(site: Window, variable: string, value: string): void {
  site.document.documentElement.style.setProperty(variable, value)
}

/** Lets the code count again, once the page has it. */
export function endPreview(site: Window, variable: string, value: string): void {
  const { style } = site.document.documentElement
  setTimeout(() => {
    if (style.getPropertyValue(variable) === value) style.removeProperty(variable)
  }, 1000)
}
