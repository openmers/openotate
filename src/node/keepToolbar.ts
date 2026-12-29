import type { Connect, ViteDevServer } from "vite"

const entry = "/@id/astro/runtime/client/dev-toolbar/entrypoint.js"

/**
 * Keeps the dev toolbar after Vite optimizes a package that is new on the site, such as one of an
 * installed component. For an address like that of the toolbar, Vite remembers the file it had before
 * and answers 504 from then on; an address with the version in it is looked up again.
 */
export function keepToolbar(server: ViteDevServer): Connect.NextHandleFunction {
  return (request, _response, next) => {
    const version = server.environments.client.depsOptimizer?.metadata.browserHash
    if (version && request.url?.endsWith(entry)) request.url += `?openotate=${version}`
    next()
  }
}
