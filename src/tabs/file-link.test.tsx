import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { barWith } from "~/testing/bar.tsx";
import { FileLink } from "~/tabs/file-link.tsx";

const boot = { editor: "vscode", root: "/app" };

const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

function fakeCopier(works = true) {
  const copied: string[] = [];
  const copier = async (text: string) => {
    copied.push(text);
    return works;
  };
  return { copied, copier };
}

async function show(
  location: string,
  options: Parameters<typeof barWith>[0] = { boot },
  copier?: (text: string) => Promise<boolean>,
) {
  const { wrapper, store } = barWith(options);
  const screen = await render(<FileLink location={location} copier={copier} />, { wrapper });
  return { screen, store };
}

describe("a file link", () => {
  test("an app file is a link that opens the editor at the line", async () => {
    const { screen } = await show("/app/src/orders.rs:57");

    await expect
      .element(screen.getByRole("link", { name: /orders\.rs:57/ }))
      .toHaveAttribute("href", "vscode://file/app/src/orders.rs:57");
  });

  test("a location with a column opens the editor at its line, not at its column", async () => {
    const { screen } = await show("/app/src/orders.rs:57:5");

    await expect
      .element(screen.getByRole("link", { name: /orders\.rs:57/ }))
      .toHaveAttribute("href", "vscode://file/app/src/orders.rs:57");
  });

  test("the link names the editor in its title", async () => {
    const { screen } = await show("/app/src/orders.rs:57");

    await expect
      .element(screen.getByRole("link"))
      .toHaveAttribute("title", "Open in VS Code. Alt+click to copy the path.");
  });

  test("the editor chosen in the settings wins over the page", async () => {
    const { wrapper, store } = barWith({ boot });
    store.state.editor = "zed";

    const screen = await render(<FileLink location="/app/src/orders.rs:57" />, { wrapper });

    await expect
      .element(screen.getByRole("link"))
      .toHaveAttribute("href", "zed://file/app/src/orders.rs:57");
  });

  test("with no editor the file is a button that copies the path", async () => {
    const { copied, copier } = fakeCopier();
    const { screen } = await show(
      "/app/src/orders.rs:57",
      { boot: { editor: "none", root: "/app" } },
      copier,
    );

    await screen.getByRole("button", { name: /orders\.rs:57/ }).click();

    expect(copied).toEqual(["/app/src/orders.rs:57"]);
  });

  test("a vendor file is a button that copies the path, not an editor link", async () => {
    const { copied, copier } = fakeCopier();
    const { screen } = await show("tokio-1.0/src/lib.rs:5", { boot }, copier);

    await screen.getByRole("button").click();

    await expect.element(screen.getByRole("link")).not.toBeInTheDocument();
    expect(copied).toEqual(["tokio-1.0/src/lib.rs:5"]);
  });

  test("the path button says copied after the copy worked", async () => {
    const { copier } = fakeCopier();
    const { screen } = await show("tokio-1.0/src/lib.rs:5", { boot }, copier);

    await screen.getByRole("button").click();

    await expect.element(screen.getByRole("button")).toHaveAttribute("data-copied", "true");
  });

  test("the path button does not say copied when the copy failed", async () => {
    const { copier } = fakeCopier(false);
    const { screen } = await show("tokio-1.0/src/lib.rs:5", { boot }, copier);

    await screen.getByRole("button").click();
    await settle();

    expect(screen.getByRole("button").element().hasAttribute("data-copied")).toBe(false);
  });

  test("alt+click on an editor link copies the path and does not follow the link", async () => {
    const { copied, copier } = fakeCopier();
    const { screen } = await show("/app/src/orders.rs:57", { boot }, copier);
    const link = screen.getByRole("link").element() as HTMLAnchorElement;
    link.addEventListener("click", (event) => event.preventDefault());

    await screen.getByRole("link").click({ modifiers: ["Alt"] });

    expect(copied).toEqual(["/app/src/orders.rs:57"]);
  });

  test("a plain click on an editor link copies nothing", async () => {
    const { copied, copier } = fakeCopier();
    const { screen } = await show("/app/src/orders.rs:57", { boot }, copier);
    const link = screen.getByRole("link").element() as HTMLAnchorElement;
    link.addEventListener("click", (event) => event.preventDefault());

    await screen.getByRole("link").click();

    expect(copied).toEqual([]);
  });

  test("an empty location is plain text", async () => {
    const { screen } = await show("");

    await expect.element(screen.getByRole("button")).not.toBeInTheDocument();
    await expect.element(screen.getByRole("link")).not.toBeInTheDocument();
  });
});
