import { describe, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-preact";

import { TabBar } from "~/ui/tab-bar.tsx";

const tabs = [
  { id: "request", label: "request" },
  { id: "queries", label: "queries", count: 3 },
  { id: "timeline", label: "timeline" },
];

describe("tab bar", () => {
  test("clicking a tab reports its id", async () => {
    const picked: string[] = [];
    const screen = await render(
      <TabBar tabs={tabs} value="request" onValueChange={(id) => picked.push(id)} />,
    );

    await screen.getByRole("button", { name: /^timeline/ }).click();

    expect(picked).toEqual(["timeline"]);
  });

  test("a tab with a count shows it", async () => {
    const screen = await render(<TabBar tabs={tabs} value="request" />);

    await expect.element(screen.getByRole("button", { name: "queries3" })).toBeVisible();
  });

  test("a tab with no count shows no number", async () => {
    const screen = await render(<TabBar tabs={tabs} value="request" />);

    await expect
      .element(screen.getByRole("button", { name: "request", exact: true }))
      .toBeVisible();
  });

  test("the current tab is marked", async () => {
    const screen = await render(<TabBar tabs={tabs} value="queries" />);

    const current = screen.getByRole("button", { name: /^queries/ });

    await expect.element(current).toHaveAttribute("data-current", "true");
  });

  test("with no current tab none is marked", async () => {
    const screen = await render(<TabBar tabs={tabs} value={null} />);

    await expect
      .element(screen.getByRole("button", { name: /^queries/ }))
      .not.toHaveAttribute("data-current");
  });

  test("an uncontrolled bar marks the tab that was clicked", async () => {
    const screen = await render(<TabBar tabs={tabs} defaultValue="request" />);

    await screen.getByRole("button", { name: /^timeline/ }).click();

    await expect
      .element(screen.getByRole("button", { name: /^timeline/ }))
      .toHaveAttribute("data-current", "true");
  });
});

describe("tab bar keyboard", () => {
  test("the right arrow moves focus to the next tab", async () => {
    const screen = await render(<TabBar tabs={tabs} value="request" />);
    (screen.getByRole("button", { name: "request", exact: true }).element() as HTMLElement).focus();

    await userEvent.keyboard("{ArrowRight}");

    await expect.element(screen.getByRole("button", { name: /^queries/ })).toHaveFocus();
  });

  test("the left arrow on the first tab goes to the last", async () => {
    const screen = await render(<TabBar tabs={tabs} value="request" />);
    (screen.getByRole("button", { name: "request", exact: true }).element() as HTMLElement).focus();

    await userEvent.keyboard("{ArrowLeft}");

    await expect.element(screen.getByRole("button", { name: /^timeline/ })).toHaveFocus();
  });

  test("End goes to the last tab and Home to the first", async () => {
    const screen = await render(<TabBar tabs={tabs} value="request" />);
    (screen.getByRole("button", { name: /^queries/ }).element() as HTMLElement).focus();

    await userEvent.keyboard("{End}");
    await userEvent.keyboard("{Home}");

    await expect
      .element(screen.getByRole("button", { name: "request", exact: true }))
      .toHaveFocus();
  });

  test("moving focus does not change the current tab", async () => {
    const picked: string[] = [];
    const screen = await render(
      <TabBar tabs={tabs} value="request" onValueChange={(id) => picked.push(id)} />,
    );
    (screen.getByRole("button", { name: "request", exact: true }).element() as HTMLElement).focus();

    await userEvent.keyboard("{ArrowRight}");

    expect(picked).toEqual([]);
  });
});
