# Laravel Debugbar UI

The interface of the debug bars for [Laravel for Rust](https://github.com/eznix86/laravel-rust-debugbar) and [Laravel for Go](https://github.com/eznix86/laravel-go-debugbar), built once as one file: `debugbar.js`.

![The Queries tab, with 500 queries shown as a few groups](docs/queries.png)

Installing a debug bar in your app? Use one of the two packages above. This repository is for working on the bar itself.

- **One file.** The script carries its own CSS. There is nothing else to load.
- **Isolated.** The bar lives in a shadow root, so the page and the bar cannot change each other's look.
- **No backend needed.** The dev page runs on saved records and a fake API.

![The Timeline tab, with an AI agent run, its model calls and its tools](docs/timeline.png)

## Quick start

You need [mise](https://mise.jdx.dev), which installs Bun, and Google Chrome for the tests.

```sh
mise install
mise x -- bun install
mise x -- bun run dev
```

Open http://localhost:5199/?record=many-queries.

| Command                   | What it does                                               |
| ------------------------- | ---------------------------------------------------------- |
| `mise x -- bun run dev`   | Starts the dev page on port 5199.                          |
| `mise x -- bun run check` | Checks format, lint rules and types.                       |
| `mise x -- bun run test`  | Builds, then runs every test.                              |
| `mise x -- bun run build` | Writes `dist/debugbar.js`.                                 |
| `mise x -- bun run all`   | Runs check, build and tests. Run it before a pull request. |

## Dev page

The menu at the top of the page changes the URL, so you can share or reload any state.

| Parameter  | Values                                                                                  |
| ---------- | --------------------------------------------------------------------------------------- |
| `record`   | `rust/orders`, `go/orders`, `ai`, `empty`, `failed`, `hostile`, `many-queries` and more |
| `page`     | The page around the bar: `plain`, `reset`, `aggressive`, `dark`                         |
| `api`      | `ok`, `slow`, `failing`                                                                 |
| `language` | `rust` or `go`, for code colors                                                         |
| `bar`      | `off` shows the page without the bar                                                    |

## Use it in a package

Download `debugbar.js` from a [release](https://github.com/eznix86/laravel-debugbar-ui/releases), serve it, and add this to the page:

```html
<script>
  window.__debugbar = { id: 42, prefix: "/_debugbar", language: "rust" };
</script>
<script src="/_debugbar/debugbar.js" defer></script>
```

| Field      | What it is                                                          |
| ---------- | ------------------------------------------------------------------- |
| `id`       | The record of this page.                                            |
| `prefix`   | The path of the endpoints below. Default: `/_debugbar`.             |
| `language` | `rust` or `go`. Without it, code has neutral colors.                |
| `editor`   | The editor that file links open, such as `vscode`.                  |
| `root`     | The path of the project on the developer's machine, for file links. |
| `stacked`  | The records of the redirects that led to this page.                 |
| `features` | What the package supports. See below.                               |

### Features

A package can leave out what it does not support yet. The bar then hides it.

| Feature            | Default | What it shows                         |
| ------------------ | ------- | ------------------------------------- |
| `logs`             | `true`  | The Logs tab.                         |
| `config`           | `true`  | The Config tab.                       |
| `explain`          | `true`  | The Explain button on a query.        |
| `query_result`     | `true`  | The Run button on a query.            |
| `timeline_queries` | `false` | A timeline row for each query.        |
| `annotations`      | `false` | Notes pinned to elements of the page. |

### Endpoints

All paths start with `prefix`. Requests that change something send the `XSRF-TOKEN` cookie back in the `X-XSRF-TOKEN` header.

| Endpoint                                     | Used for                                        |
| -------------------------------------------- | ----------------------------------------------- |
| `GET /requests`                              | The history, and new requests, every 2 seconds. |
| `DELETE /requests`                           | Clear the history.                              |
| `GET /requests/{id}`                         | One record.                                     |
| `GET /requests/{id}/queries/{index}/explain` | The plan of a query.                            |
| `GET /requests/{id}/queries/{index}/result`  | The rows of a query.                            |
| `GET /logs`, `GET /config`                   | The Logs and Config tabs.                       |
| `DELETE /cache?key=&store=`                  | Forget a cache key.                             |
| `GET` and `POST /annotations`                | List and add notes.                             |
| `PATCH` and `DELETE /annotations/{id}`       | Change and delete a note.                       |

The bar also follows the page's own `fetch` and XHR calls. Send the record id in the `X-Debugbar-Id` response header. The shape of a record is in [`src/types/record.ts`](src/types/record.ts).

## Find your way in the code

| Folder        | What is in it                                                       |
| ------------- | ------------------------------------------------------------------- |
| `src/tabs`    | One folder per tab.                                                 |
| `src/layouts` | The frame, the request menu, the settings and the annotation layer. |
| `src/ui`      | Small shared components.                                            |
| `src/store`   | The state of the bar.                                               |
| `src/dev`     | The dev page and its fake API. Never part of the build.             |
| `fixtures`    | Records from the example apps, and records written by hand.         |

- Tests sit beside the file they test. Tests of the whole bar are in `tests`.
- Imports start with `~/`, `~fixtures/` or `~tests/`, never `./` or `../`.
- Fixtures hold no private data. A test fails on a home path, a password hash or a real email address.

## Release

1. Change the version with `mise x -- bun pm version <version> --no-git-tag-version`, and merge it.
2. Push the tag `v<version>`.

GitHub Actions runs every check, then publishes the release with `debugbar.js` and its checksum, `debugbar.js.sha256`.

## License

[MIT](LICENSE)
