# laravel-debugbar-ui

One debugbar script and one stylesheet for the Rust and Go packages. It runs without a backend.

## Run

Use Bun 1.5 through mise. There is no global `vp`.

```sh
mise x -- bun install
mise x -- bun run dev
```

Open http://localhost:5199. The port is fixed. The command fails if the port is taken.

## Build, check, test

```sh
mise x -- bun run build
mise x -- bun run check
mise x -- bun run test
mise x -- bun run all
```

The build writes exactly two files: `dist/debugbar.js` and `dist/debugbar.css`.
The tests need Google Chrome. They start their own server and do not use port 5199.

## Dev page states

The state is in the URL: `/?record=ai&page=aggressive&api=slow`.

| Parameter  | Values                                                                            |
| ---------- | --------------------------------------------------------------------------------- |
| `record`   | `rust/orders`, `go/demo`, `ai`, `empty`, `failed`, `hostile`, `many-queries`, ... |
| `page`     | `plain`, `reset`, `aggressive`, `dark`                                            |
| `api`      | `ok`, `slow`, `failing`                                                           |
| `language` | `rust` or `go`: sets the language the page sends. Optional.                       |
| `bar`      | `off`: shows the host page without the bar. Optional.                             |
| `css`      | `missing`: the stylesheet link fails to load. Optional.                           |

Saving, resolving and deleting an annotation works in memory.
The dev code is in `src/dev` and is never part of `dist`.

## Fixtures

`fixtures/rust` and `fixtures/go` hold records saved from the example apps, cleaned of private data.
`fixtures/synthetic` holds records written by hand. A test fails when a fixture holds a home path,
a password hash or an email that is not on example.com.

## Use in a package

Copy `dist/debugbar.js` and `dist/debugbar.css` into the package assets.
The page loads them as before:

```html
<link rel="stylesheet" href="debugbar.css" />
<script>
  window.__debugbar = { id, editor, root, prefix, stacked, features, language: "rust" };
</script>
<script src="debugbar.js" defer></script>
```

`language` is `rust` or `go`. When it is missing, the bar uses neutral code colors.

## How the bar is built

The bar lives in a `<laravel-debugbar>` element with an open shadow root, so page CSS cannot change it.
The script finds the page link to `debugbar.css`, puts a link with the same `href` in the shadow root,
and shows the bar when both have loaded. If the stylesheet fails, the bar still appears.
The `html.dbb-picking` rule works from the page link.

The whole bar is Preact: the frame, the request menu, the settings screen, the annotation layer (picking, note popup, pins) and every tab (Request, Queries, Timeline, Exceptions, Inertia, Custom, Session, Config, Logs, Messages, Views, AI, Annotations, and the activity tabs Cache, Redis, Mail, HTTP, Notifications, Broadcasts).
Loading new requests (`src/tracking.ts`), the history (`src/history.ts`) and the annotations (`src/annotations`) are plain TypeScript on the same store (`src/store`).
Copy buttons use `src/copy-text.ts`: the clipboard when the page has one, else a temporary field in the shadow root and the copy command. This also works on a plain `http://` page.
The stylesheet is `src/styles/debugbar.css`.
Imports of our own code use `~/` for `src`, `~fixtures/` and `~tests/` for those folders, also in the same folder. `vp check` fails on a `./` or `../` import.
Component tests sit beside the component (`*.test.tsx`), logic tests beside the logic (`*.test.ts`).
