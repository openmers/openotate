---
"openotate": patch
---

- A note follows its element when the file changes: the agent and the pin get the new line, also when the element is replaced by another. When it is taken out of the code, the pin goes away and the agent sees `gone`.
- That also works for changes made while the dev server was off.
- A note or reply you are writing survives the reload that a change in an `.astro` file causes.
- An error stays in the panel until you do something else.
