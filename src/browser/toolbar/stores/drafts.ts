/**
 * What is typed but not sent. It outlives a reload, which an agent causes by editing an `.astro`
 * file, and ends with the tab.
 */
const keyOf = (name: string) => `openotate:draft:${name}`

export const newNote = "new"

export const hasDraft = (name: string): boolean => sessionStorage.getItem(keyOf(name)) !== null

export function saveDraft(name: string, form: HTMLFormElement): void {
  sessionStorage.setItem(keyOf(name), JSON.stringify([...new FormData(form)]))
}

export function dropDraft(name: string): void {
  sessionStorage.removeItem(keyOf(name))
}

/** Fills the form with its draft, if it has one. */
export function restoreDraft(name: string, form: HTMLFormElement): void {
  const saved: [string, string][] = JSON.parse(sessionStorage.getItem(keyOf(name)) ?? "[]")
  for (const [field, value] of saved) {
    const input = form.elements.namedItem(field)
    if (input instanceof HTMLTextAreaElement || input instanceof RadioNodeList) input.value = value
  }
}
