import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll } from "~tests/browser/open.ts";
import {
  namesWidth,
  settled,
  shadow,
  showTimeline,
  timelineRows,
  type Dock,
} from "~tests/browser/timeline-view.ts";

afterEach(closeAll);

type Window_ = Window & typeof globalThis & { __stale?: boolean };

describe.each([
  { names: 160, saved: { dock: "right", width: 280 } },
  { names: 292, saved: {} },
])("a name column of $names px", ({ saved }) => {
  const queryRows = (root: ShadowRoot) =>
    [...root.querySelectorAll<HTMLElement>(".dbb-tl-row[data-row]")].filter(
      (row) => row.querySelector(".dbb-tl-name")?.textContent === "Query",
    );

  test("cuts the SQL of a query with an ellipsis", async () => {
    const opened = await showTimeline(false, "rust/orders", saved);

    const details = queryRows(shadow(opened)).map((row) => row.querySelector(".dbb-tl-detail")!);

    expect(details).toHaveLength(3);
    expect(details.map((node) => node.scrollWidth > node.clientWidth)).toEqual([true, true, true]);
    expect(details.map((node) => getComputedStyle(node).textOverflow)).toEqual([
      "ellipsis",
      "ellipsis",
      "ellipsis",
    ]);
  });

  test("keeps the type label of a query whole", async () => {
    const opened = await showTimeline(false, "rust/orders", saved);

    const labels = queryRows(shadow(opened)).map(
      (row) => row.querySelector(".dbb-tl-name") as HTMLElement,
    );

    const cut = labels.map((label) => {
      const text = opened.document.createRange();
      text.selectNodeContents(label);
      return (
        label.scrollWidth > label.clientWidth ||
        text.getBoundingClientRect().width > label.getBoundingClientRect().width + 0.01
      );
    });

    expect(cut).toEqual([false, false, false]);
  });

  test("never reaches the bars", async () => {
    const opened = await showTimeline(false, "rust/orders", saved);

    const reaching = timelineRows(opened).filter(
      (row) =>
        row.querySelector(".dbb-tl-label")!.getBoundingClientRect().right >
        row.querySelector(".dbb-tl-track")!.getBoundingClientRect().left + 0.5,
    );

    expect(reaching).toHaveLength(0);
  });
});

describe.each<Dock>([
  { name: "bottom", dock: "bottom", width: 440 },
  { name: "right 600", dock: "right", width: 600 },
  { name: "right 280", dock: "right", width: 280 },
])("the name column in the $name dock", ({ dock, width }) => {
  test("starts at 40% of the timeline, between 160px and 292px", async () => {
    const opened = await showTimeline(false, "rust/demo", { dock, width });
    const timeline = shadow(opened).querySelector(".dbb-timeline")!.getBoundingClientRect().width;

    const expected = Math.min(Math.max(timeline * 0.4, 160), 292);

    expect(namesWidth(opened)).toBeCloseTo(expected, 0);
  });
});

describe("a dragged width", () => {
  const drag = (opened: Awaited<ReturnType<typeof showTimeline>>, by: number) => {
    const handle = shadow(opened).querySelector(".dbb-tl-handle") as HTMLElement;
    const win = opened.window as unknown as typeof globalThis;
    const fire = (type: string, clientX: number) =>
      handle.dispatchEvent(
        new win.PointerEvent(type, { pointerId: 1, button: 0, clientX, bubbles: true }),
      );
    fire("pointerdown", 500);
    fire("pointermove", 500 + by);
    fire("pointerup", 500 + by);
  };

  test("is still there after a reload", async () => {
    const opened = await showTimeline(true, "rust/demo");
    const before = namesWidth(opened);
    drag(opened, 100);
    await expect.poll(() => namesWidth(opened)).toBeCloseTo(before + 100, 0);
    const win = opened.window as Window_;
    win.__stale = true;

    win.location.reload();

    await expect.poll(() => win.__stale).toBeUndefined();
    await expect
      .poll(() => shadow(opened).querySelector(".dbb-tl-axis .dbb-tl-label"))
      .not.toBeNull();
    await settled(opened);
    expect(namesWidth(opened)).toBeCloseTo(before + 100, 0);
  });

  test("is limited again to half of a narrower timeline", async () => {
    const opened = await showTimeline(false, "rust/demo", { timelineNames: 392 });

    (shadow(opened).querySelector(".dbb-timeline") as HTMLElement).style.width = "600px";
    await settled(opened);

    expect(namesWidth(opened)).toBeCloseTo(300, 0);
  });
});
