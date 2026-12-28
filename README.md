# Openotate

Point at an element in the Astro dev toolbar, write a note, and your coding agent gets the exact source line.

Made for one stack: Astro 7, React 19, Tailwind CSS 4 and shadcn/ui.

> Early work, not on npm yet. The first part is done: in `astro dev`, every element carries `data-ot-src` with the file, line and column that wrote it. The toolbar, the notes and the MCP server come next.

## What it marks

| Element                                  | Points at                                 |
| ---------------------------------------- | ----------------------------------------- |
| HTML in an `.astro` file                 | the `.astro` file                         |
| React in an island (`client:*`)          | the `.tsx` file                           |
| React without `client:*`                 | the `.tsx` file                           |
| A shadcn component used in a `.tsx` file | the place it is used, not `components/ui` |

A React component used directly in an `.astro` file points at its own file for now. `astro build` output has no trace of Openotate.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
