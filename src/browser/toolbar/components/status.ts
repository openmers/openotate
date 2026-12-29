import type { Note, Status } from "../../../shared/note.ts"

type Look = { label: string; sign: string; color: string }

/** Each status has its own sign, so color is not the only difference. */
const statusLook: Record<Status, Look> = {
  pending: { label: "Open", sign: "○", color: "bg-pending" },
  acknowledged: { label: "In progress", sign: "◐", color: "bg-acknowledged" },
  feedback: { label: "To review", sign: "◆", color: "bg-feedback" },
  resolved: { label: "Resolved", sign: "✓", color: "bg-resolved" },
  dismissed: { label: "Dismissed", sign: "✕", color: "bg-dismissed" },
}

const question: Look = { label: "Needs your answer", sign: "?", color: "bg-feedback" }

export const isQuestion = ({ status, waitingFor }: Note): boolean =>
  waitingFor === "owner" && status !== "feedback"

export const lookOf = (note: Note): Look => (isQuestion(note) ? question : statusLook[note.status])
