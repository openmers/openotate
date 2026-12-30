# Openotate

[Türkçe](README.tr.md)

Point at an element in the Astro dev toolbar, write a note, and your coding agent gets the exact source line.

Made for one stack: Astro 7, React 19, Tailwind CSS 4 and shadcn/ui.

## Install

```bash
npx astro add openotate
```

or by hand:

```js
// astro.config.mjs
import react from "@astrojs/react"
import { defineConfig } from "astro/config"
import openotate from "openotate"

export default defineConfig({ integrations: [react(), openotate()] })
```

Start `astro dev` and connect your agent to the address it prints:

```bash
claude mcp add --transport http openotate http://localhost:4321/__openotate/mcp
```

The address has the port of your site. If you work on several sites, give each a port of its own (`server: { port }` in the Astro config) and add the agent per project.

## Use

1. Open Openotate in the dev toolbar and click an element. ↑ and ↓ choose the element around or inside it, Shift+click adds more elements.
2. Write what should change. Enter saves. On a shadcn component you choose between this one and every one.
3. Tell your agent: "Watch my Openotate notes and work on them."
4. The pin shows where a note is: ○ open, ◐ in progress, ◆ to review. Reply to send it back, or resolve it. Only you can resolve a note.

"Edit text" in the panel lets you change texts yourself: click one, type, press Enter, and it is written in your code. No agent is needed. When a text is in several places, you choose which one; when the code does not have it as it is on the page, such as a computed price, it becomes a note.

To move an element, click it and drag it by its handle, or drag the element itself; a line shows where it goes. ↑ and ↓ on the bar over it move it by one, ⤴ chooses the element around it, and the last two buttons duplicate and delete it. The code changes with it at once, without an agent: a component such as `<Hero />` moves in the page that uses it. When it takes more than moving code, such as one item of a list from data or a place in another file, it becomes a note.

🕘 in the panel shows every move, copy and deletion, every change made with "Edit text" and every change an agent made for a note, the newest first. Undo takes back only that one and keeps the others. When the same code changed again since, it changes nothing and says so. A click on its time folds the code. The last 100 changes are kept; what you change in your editor is not among them, unless an agent works on a note at that moment.

⚙ in the panel opens the settings:

- **AI editor**: opens the site inside an editor. On the left are the components of [Bejamas UI](https://ui.bejamas.com/components) or [shadcn/ui](https://ui.shadcn.com/docs/components); drag one to its place in the site and it becomes a note for your agent, which installs it and puts it there. The components in `src/components` and those your site already has from the library come first. The first time, the editor asks which library you want. Beside them are the notes, the pages as a tree and the changes; above the site you choose what a click does and how wide the site is.
  - **Layers** shows the page as a tree of components and elements. Choose one to leave a note on it.
  - **Theme** has the colors and the radius of your own Tailwind theme, with a value for each block that sets one, such as `:root` and `.dark`. Pick a color or type a value: the site shows it at once, and it is written in your style sheet the way it was there, such as `oklch(…)`.
- **Claude makes the changes**: Claude Code starts by itself for each new note or reply, and the note comes back for review. It needs the `claude` command and uses your account. It can read and edit files and read pages of sites you link in a note, not run commands, and starts only when the dev server is reachable from your computer alone. Leave it off when an agent already watches your notes, or both will work on them.
- **Install without asking**: off by default. When a note needs a package or a component, the agent asks, the panel shows the exact command under the note, and it runs when you click Install. Only packages, shadcn and Bejamas components can be asked for. Files you already have stay as they are, except `package.json` and the lockfile. The added files are in 🕘 and can be undone; the package itself stays in `node_modules`. Turn this on to skip the question.
- **Language**: English, Chinese, Hindi, Spanish, Arabic, French, Bengali or Turkish. The first time, it follows your browser.

To choose the library for everyone who works on the site, so that the editor does not ask:

```js
openotate({ components: "bejamas" }) // or "shadcn"
```

⏸ in the panel stops CSS animations and videos. The copy button gives the open notes as text for an agent without MCP. A click on a source line shows the file at that line, with the other files of the site beside it; from there it opens in your editor. Drag the panel by its title bar to move it.

## Make the editor your own

All of it is set in the Astro config. What stands at the top is for every page; an entry in `editors` is for its `pages` and changes only what it names.

```js
openotate({
  components: ["site", "shadcn"],
  editors: [
    {
      name: "Email",
      pages: "/emails/**",
      components: [
        { title: "Our email parts", files: "src/components/email/**" },
        {
          title: "React Email",
          items: [
            {
              name: "Button",
              from: "@react-email/components",
              page: "https://react.email/docs/components/button",
            },
          ],
        },
      ],
      side: ["components", "Templates", "notes"],
      topBar: false,
      clicks: ["note"],
    },
  ],
  panels: [{ name: "Templates", entrypoint: "./src/editor/templates.ts" }],
})
```

| Option       | What it takes                                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components` | `"bejamas"` or `"shadcn"` as the first choice, or a list of all there is: `"site"`, `"bejamas"`, `"shadcn"` and groups of your own with `files` or `items`. Files a group names are shown only in the editors that have the group |
| `side`       | the parts beside the site, in this order: `components`, `layers`, `notes`, `pages`, `theme`, `changes`, `settings` and the names of your panels                                                                                   |
| `topBar`     | `false`, or some of `page`, `clicks`, `sizes`                                                                                                                                                                                     |
| `clicks`     | some of `note`, `text`, `try`; without buttons for them in the bar the first one counts                                                                                                                                           |
| `panels`     | parts of your own: a name, an optional `icon` as `<svg>` code, and a file or a module of a package                                                                                                                                |

A panel gets a place to fill and the site. It can use any framework; return a function to clean up:

```ts
// src/editor/templates.ts
import type { EditorPanel } from "openotate"

const panel: EditorPanel = (place, site) => {
  const button = document.createElement("button")
  button.textContent = "Start from the invoice"
  button.onclick = () => site.addNote("Use the invoice template")
  place.append(button)
}
export default panel
```

`site.document()` is the open page and `site.onPage(listener)` tells which one it is. The panel is in a shadow root, so the styles of your site do not reach it: use inline styles, or put a `<style>` in `place`. After a change in a panel, load the editor again.

Without a bar, close the editor with the Openotate button of the dev toolbar, or turn it off in `settings`. Keep `notes` if agents may ask to install something, as you agree there.

## What the agent gets

|           |                                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------ |
| Source    | `file:line:column` in the `.astro` or `.tsx` file, also for React without `client:*`                   |
| Component | the shadcn component, its variant and size, and the file that defines it                               |
| Island    | the island's component and `client:*` directive, or none                                               |
| Tailwind  | the CSS of the classes, the theme tokens in it, and better names for fixed values (`p-[16px]` → `p-4`) |
| Element   | text, classes, HTML, selector, selected text                                                           |

A component points at the place it is used when it passes its props on to its element, as shadcn components do. Otherwise the note points at the element in the component's own file.

## Tools

| Tool          | What it does                                  |
| ------------- | --------------------------------------------- |
| `watch`       | waits for notes that need the agent           |
| `list`, `get` | read notes                                    |
| `acknowledge` | says work has started                         |
| `feedback`    | hands a finished note back for review         |
| `ask`         | asks you a question                           |
| `dismiss`     | closes a note without a change, with a reason |
| `install`     | asks you to install a package or component    |
| `read_page`   | reads a page of a site you linked in the note |

## Good to know

- `astro build` output has no trace of Openotate.
- Notes are in `.openotate/` in your project. Git ignores the folder.
- Only programs on your computer can reach the MCP address; web pages cannot.
- The first note on an element with a fixed value such as `w-[13px]` takes about two seconds, while Tailwind compares its classes.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
