import { sharedAtom } from "./shared.ts"

/** Notes the owner folded away or opened, by id; of the others only the first is open. */
export const $folded = sharedAtom<Record<string, boolean>>("folded", {})

export const foldNote = (id: string, folded: boolean): void =>
  $folded.set({ ...$folded.get(), [id]: folded })
