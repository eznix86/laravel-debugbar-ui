import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll } from "~tests/browser/open.ts";
import { rowNamed, settled, shadow, showTimeline } from "~tests/browser/timeline-view.ts";

afterEach(closeAll);

describe.each(["light", "dark"])("a selected row in the %s theme", (theme) => {
  const paint = (opened: Awaited<ReturnType<typeof showTimeline>>, name: string) => {
    const row = rowNamed(opened, name);
    return {
      name: opened.window.getComputedStyle(row.querySelector(".dbb-tl-label")!).backgroundColor,
      outline: opened.window.getComputedStyle(row.querySelector(".dbb-tl-bar")!).outlineStyle,
    };
  };

  test("has a tint on its name column", async () => {
    const opened = await showTimeline(true, "rust/demo", { theme });
    const other = paint(opened, "Query").name;

    rowNamed(opened, "Handler").click();

    await expect
      .poll(() => shadow(opened).querySelectorAll(".dbb-tl-row.is-selected").length)
      .toBe(1);
    await settled(opened);
    expect(paint(opened, "Handler").name).not.toBe(other);
  });

  test("has an outline on its bar", async () => {
    const opened = await showTimeline(true, "rust/demo", { theme });

    rowNamed(opened, "Handler").click();

    await expect.poll(() => paint(opened, "Handler").outline).toBe("solid");
    expect(paint(opened, "Query").outline).toBe("none");
  });
});
