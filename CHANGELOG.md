# openotate

## 0.1.3

### Patch Changes

- c3e99fd: - The toolbar works while the page has a `<dialog>` open with `showModal()`: you can leave notes on what is in it.
  - Kate opens the file at the right line, and is found when it is running.

## 0.1.2

### Patch Changes

- f9e392f: - A note follows its element when the file changes: the agent and the pin get the new line, also when the element is replaced by another. When it is taken out of the code, the pin goes away and the agent sees `gone`.
  - That also works for changes made while the dev server was off.
  - A note or reply you are writing survives the reload that a change in an `.astro` file causes.
  - An error stays in the panel until you do something else.

## 0.1.1

### Patch Changes

- Fixes from trying it on a site with the current shadcn:
  
  - The toolbar lies over an open dialog of the page, and a click in it no longer closes that dialog.
  - The agent gets the values CSS variables have on the page, such as `--primary` and your own `--radius`, instead of Tailwind's defaults.
  - The agent gets the variant and size of components that do not write them on the page.
  - A note says "Needs your answer" when the agent asked something.
  - The panel says so when no editor could be opened and while a note is being added.
  - The toolbar stays open when the page reloads.

## 0.1.0

### Minor Changes

- 3a43e69: Leave notes on elements of an Astro dev site and give them to a coding agent over MCP, with the source line, the shadcn component, the island and the Tailwind theme of each element.
