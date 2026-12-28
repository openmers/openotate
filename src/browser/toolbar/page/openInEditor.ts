/** Opens `file:line:column` in the editor that runs on this computer; Vite knows which one. */
export function openInEditor(source: string): void {
  const { root } = (window as unknown as { __astro_dev_toolbar__: { root: string } })
    .__astro_dev_toolbar__
  void fetch(`/__open-in-editor?file=${encodeURIComponent(root + source)}`)
}
