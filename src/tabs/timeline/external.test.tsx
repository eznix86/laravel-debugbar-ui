import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { createExternal, useExternal } from "~/tabs/timeline/external.ts";

describe("an external value", () => {
  test("gives the value it was made with", () => {
    expect(createExternal(3).get()).toBe(3);
  });

  test("tells its listeners when the value changes", () => {
    const source = createExternal(1);
    const heard: number[] = [];
    source.subscribe(() => heard.push(source.get()));

    source.set(2);
    source.set(2);
    source.set(3);

    expect(heard).toEqual([2, 3]);
  });

  test("stops telling a listener that unsubscribed", () => {
    const source = createExternal(1);
    let heard = 0;
    const stop = source.subscribe(() => (heard += 1));
    stop();

    source.set(2);

    expect(heard).toBe(0);
  });
});

describe("reading an external value in a component", () => {
  const Reader = ({ source }: { source: ReturnType<typeof createExternal<Set<string>>> }) => (
    <p>{useExternal(source, (keys) => keys.has("a")) ? "has a" : "no a"}</p>
  );

  test("shows the value it selects", async () => {
    const source = createExternal(new Set(["a"]));

    const screen = await render(<Reader source={source} />);

    await expect.element(screen.getByText("has a")).toBeVisible();
  });

  test("draws again when the selected part changes", async () => {
    const source = createExternal(new Set<string>());
    const screen = await render(<Reader source={source} />);

    source.set(new Set(["a"]));

    await expect.element(screen.getByText("has a")).toBeVisible();
  });
});
