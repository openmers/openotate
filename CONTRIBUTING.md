# Contributing to Openotate

## Setup

- Node.js 26 (`.nvmrc`); the oldest that works is in `engines` in `package.json`
- pnpm 10 (`packageManager` in `package.json`)

```bash
pnpm install
pnpm dev                              # builds the package and opens the playground site
pnpm exec e2e-web install chromium    # once, for the browser tests
```

## Layout

```
src/node       runs in the Astro dev server
src/browser    runs in the page; no Node.js APIs
src/shared     used by both: notes, what can happen to them, messages
playground     an Astro + React + Tailwind + shadcn site to try changes on
e2e            browser tests against the playground
```

## The gate: `pnpm verify`

| Command                 | Checks                                                    |
| ----------------------- | --------------------------------------------------------- |
| `pnpm lint`             | Biome; `pnpm format` fixes                                |
| `pnpm check:size`       | no source file over 250 lines; aim under 150              |
| `pnpm typecheck`        | types                                                     |
| `pnpm build`            | the package builds                                        |
| `pnpm check:production` | a site built with Openotate has no trace of it            |
| `pnpm test`             | Vitest unit tests, next to the file they cover            |
| `pnpm test:e2e`         | browser tests; they use `dist`, so run `pnpm build` first |

CI runs the same parts side by side, plus `pnpm check:packages` for known holes in packages. `main` only takes a commit that passed:

```bash
git push origin HEAD:refs/heads/slice-1
gh run watch --exit-status
git push origin HEAD:main && git push origin --delete slice-1
```

## Release

A change users notice comes with a changeset: `pnpm changeset`. To publish, run `pnpm release:version`, commit, get it to `main`, then push the tag:

```bash
git tag v0.1.0 && git push origin v0.1.0
```

`release.yml` publishes it. npm must know the workflow as a trusted publisher of the package; the first version has to be published by hand, because npm sets that per package.

## Rules

- Comments and commit messages are in English. A subject starts with a verb: `Add the note list`.
- One commit does one thing. New logic comes with a test; a bug fix starts with a test that fails.
- Do not copy code from Agentation: its license does not allow use in a competing tool.
- Report security problems as described in [SECURITY.md](SECURITY.md).
