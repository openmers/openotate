import type { Note, Status } from "../../../shared/note.ts"
import type { Texts } from "../texts/en.ts"

type Look = { label: keyof Texts["status"]; sign: string; color: string }

/** Each status has its own sign, so color is not the only difference. */
const statusLook: Record<Status, Look> = {
  pending: { label: "pending", sign: "○", color: "bg-pending" },
  acknowledged: { label: "acknowledged", sign: "◐", color: "bg-acknowledged" },
  feedback: { label: "feedback", sign: "◆", color: "bg-feedback" },
  resolved: { label: "resolved", sign: "✓", color: "bg-resolved" },
  dismissed: { label: "dismissed", sign: "✕", color: "bg-dismissed" },
}

const question: Look = { label: "question", sign: "?", color: "bg-feedback" }

export const isQuestion = ({ status, waitingFor }: Note): boolean =>
  waitingFor === "owner" && status !== "feedback"

export const lookOf = (note: Note): Look => (isQuestion(note) ? question : statusLook[note.status])
