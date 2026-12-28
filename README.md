# Openotate

Point at an element in the Astro dev toolbar, write a note, and your coding agent gets the exact source line.

Made for one stack: Astro 7, React 19, Tailwind CSS 4 and shadcn/ui.

> Early work, not on npm yet.

## What it marks

| Element                                | Points at                              |
| -------------------------------------- | -------------------------------------- |
| HTML in an `.astro` file               | the `.astro` file                      |
| React in an island (`client:*`)        | the `.tsx` file                        |
| React without `client:*`               | the `.tsx` file                        |
| A component used in either, shadcn too | the place it is used, not its own file |

A component points at the place it is used when it passes its props on to its element, as shadcn components do; otherwise at the element in its own file. `astro build` output has no trace of Openotate.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
