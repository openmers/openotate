import type { Note } from "./note.ts"

/** The notes as text, to paste into an agent that is not connected over MCP. */
export function toMarkdown(notes: readonly Note[]): string {
  return notes
    .map((note, index) => {
      const lines = [`${index + 1}. ${note.comment.replaceAll("\n", "\n   ")}`]
      for (const target of note.targets) {
        const source = target.source ?? target.inside
        lines.push(
          `   - \`<${target.tag}>\` ${source ? `in \`${source}\`` : `at \`${target.selector}\``}`,
        )
        if (note.scope === "component" && target.componentFile) {
          lines.push(`   - Change the component for every use: \`${target.componentFile}\``)
        }
      }
      if (note.selectedText) lines.push(`   - Selected text: "${note.selectedText}"`)
      lines.push(`   - Page: ${note.page} (${note.viewport})`)
      for (const { from, text } of note.thread) {
        lines.push(`   - ${from === "agent" ? "Agent" : "Owner"}: ${text}`)
      }
      return lines.join("\n")
    })
    .join("\n\n")
}
