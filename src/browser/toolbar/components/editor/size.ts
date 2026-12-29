import { type Device, devices } from "../../stores/editor.ts"

export type Sizes = { width: number; height: number }

/** How large the site is laid out and how much smaller it is shown, to fit in the room there is. */
export function sizeOf(device: Device, room: Sizes): Sizes & { scale: number } {
  const width = devices[device] ?? room.width
  const scale = Math.min(1, room.width / width)
  return { width, height: room.height / scale, scale }
}
