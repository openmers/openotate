import type { Actor, Note, Status } from "./note.ts"

type Action = {
  actor: Actor
  /** The status a note gets, by the status it has; the action is refused for a status left out. */
  to: Partial<Record<Status, Status>>
  waitingFor: Actor | null
}

export type AgentAction = "acknowledge" | "feedback" | "dismiss" | "ask"
export type OwnerAction = "reply" | "reopen" | "resolve"
export type ActionName = AgentAction | OwnerAction

const fromOpen = (status: Status): Action["to"] => ({ pending: status, acknowledged: status })

/** Everything that can happen to a note. Only the owner closes one as resolved. */
export const actions: Record<ActionName, Action> = {
  acknowledge: { actor: "agent", to: fromOpen("acknowledged"), waitingFor: null },
  feedback: { actor: "agent", to: fromOpen("feedback"), waitingFor: "owner" },
  dismiss: { actor: "agent", to: fromOpen("dismissed"), waitingFor: null },
  ask: {
    actor: "agent",
    to: { pending: "pending", acknowledged: "acknowledged" },
    waitingFor: "owner",
  },
  reply: {
    actor: "owner",
    to: {
      pending: "pending",
      acknowledged: "acknowledged",
      feedback: "pending",
      resolved: "pending",
      dismissed: "pending",
    },
    waitingFor: "agent",
  },
  reopen: {
    actor: "owner",
    to: { feedback: "pending", resolved: "pending", dismissed: "pending" },
    waitingFor: "agent",
  },
  resolve: {
    actor: "owner",
    to: { ...fromOpen("resolved"), feedback: "resolved", dismissed: "resolved" },
    waitingFor: null,
  },
}

/** @throws when the note's status does not allow the action. */
export function applyAction(
  note: Note,
  name: ActionName,
  text: string | undefined,
  at: string,
): Note {
  const { actor, to, waitingFor } = actions[name]
  const status = to[note.status]
  if (!status) throw new Error(`Cannot ${name} note ${note.id}: it is ${note.status}`)
  const thread = text ? [...note.thread, { from: actor, text, at }] : note.thread
  // An answer in words is an answer to what the agent wanted to install as well.
  const install = actor === "owner" && note.install?.state === "asked" ? null : note.install
  return { ...note, status, waitingFor, thread, install }
}
