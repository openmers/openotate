import type { Status } from "../../../shared/note.ts"

/** Each status has its own sign, so color is not the only difference. */
export const statusLook: Record<Status, { label: string; sign: string; color: string }> = {
  pending: { label: "Open", sign: "○", color: "bg-pending" },
  acknowledged: { label: "In progress", sign: "◐", color: "bg-acknowledged" },
  feedback: { label: "To review", sign: "◆", color: "bg-feedback" },
  resolved: { label: "Resolved", sign: "✓", color: "bg-resolved" },
  dismissed: { label: "Dismissed", sign: "✕", color: "bg-dismissed" },
}
