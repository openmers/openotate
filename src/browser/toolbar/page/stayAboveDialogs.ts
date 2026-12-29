/** The browser shows a popover with a frame and in the middle; the toolbar places its own parts. */
const bare =
  "inset: auto; width: 0; height: 0; margin: 0; border: 0; padding: 0; background: none; overflow: visible"

/**
 * Keeps the dev toolbar usable while the page has a `<dialog>` open with `showModal()`. The browser
 * blocks everything outside such a dialog, so the toolbar moves into it, as a popover: that lies
 * over the dialog and does not take part in its layout. It moves back when the dialog closes.
 */
export function stayAboveDialogs(toolbar: HTMLElement): void {
  let open: Element[] = []

  const place = () => {
    const modal = [...document.querySelectorAll("dialog:modal")]
    // In the order they were opened: only the last one can be used.
    open = [
      ...open.filter((dialog) => modal.includes(dialog)),
      ...modal.filter((dialog) => !open.includes(dialog)),
    ]
    const dialog = open.at(-1)
    const home = dialog ?? document.body
    // Astro itself puts the toolbar back in the body after a view transition, still as a popover.
    const isPopover = toolbar.popover !== null
    if (toolbar.parentElement === home && isPopover === Boolean(dialog)) return
    toolbar.popover = dialog ? "manual" : null
    toolbar.style.cssText = dialog ? bare : ""
    home.append(toolbar)
    if (dialog) toolbar.showPopover()
  }

  // The dialog can also be taken off the page while it is open, with the toolbar in it.
  new MutationObserver(place).observe(document, {
    subtree: true,
    childList: true,
    attributeFilter: ["open"],
  })
  place()

  // Pages close a dialog on a click outside its box, and the toolbar is outside.
  for (const type of ["pointerdown", "mousedown", "touchstart", "click"]) {
    toolbar.addEventListener(type, (event) => {
      if (open.length > 0) event.stopPropagation()
    })
  }
}
