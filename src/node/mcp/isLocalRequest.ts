import type { IncomingHttpHeaders } from "node:http"

const loopbackAddress = /^(::1|(::ffff:)?127\.\d+\.\d+\.\d+)$/
const loopbackName = /^(localhost|.+\.localhost|127\.\d+\.\d+\.\d+|\[::1\])$/

/** Whether only this computer can use the address. */
export const isLoopback = (address: string): boolean => loopbackAddress.test(address)

/**
 * Whether a request comes from a program on this computer and not from a web page.
 *
 * The address alone is not enough: a page open in the browser can also reach localhost, directly
 * (its `Origin` gives it away) or under a name it points at 127.0.0.1 (its `Host` does).
 */
export function isLocalRequest(request: {
  headers: IncomingHttpHeaders
  socket: { remoteAddress?: string | undefined }
}): boolean {
  const { host = "", origin } = request.headers
  return (
    isLoopback(request.socket.remoteAddress ?? "") &&
    loopbackName.test(host.replace(/:\d+$/, "").toLowerCase()) &&
    (origin === undefined || origin === `http://${host}` || origin === `https://${host}`)
  )
}
