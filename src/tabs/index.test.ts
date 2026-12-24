import { describe, expect, test } from "vite-plus/test";

import { aRecord, aView } from "~/testing/bar.tsx";
import { listTabs, type TabContext } from "~/tabs/index.ts";

const context = (overrides: Partial<TabContext> = {}): TabContext => ({
  record: null,
  hideEmpty: false,
  logsLines: null,
  configLoaded: false,
  annotationsOn: false,
  pendingAnnotations: 0,
  timelineCount: () => 0,
  ...overrides,
});

const ids = (ctx: TabContext) => listTabs(ctx).map((tab) => tab.id);

describe("the tab list", () => {
  test("a bar with no record yet shows the four basic tabs", () => {
    const tabs = ids(context());

    expect(tabs).toEqual(["request", "queries", "messages", "timeline"]);
  });

  test("the Views tab appears when the record has view renders", () => {
    const record = aRecord([aView("orders.index")]);

    const tabs = ids(context({ record }));

    expect(tabs).toContain("views");
  });

  test("the Views tab is hidden when the record has none", () => {
    const tabs = ids(context({ record: aRecord() }));

    expect(tabs).not.toContain("views");
  });

  test("the Views tab counts view renders", () => {
    const record = aRecord([aView("a"), aView("b")]);

    const views = listTabs(context({ record })).find((tab) => tab.id === "views");

    expect(views?.count).toBe(2);
  });

  test("hide empty removes Queries and Messages when they have no rows", () => {
    const tabs = ids(context({ record: aRecord(), hideEmpty: true }));

    expect(tabs).toEqual(["request", "timeline"]);
  });

  test("annotations show only when the page turns them on", () => {
    const off = ids(context({ annotationsOn: false }));
    const on = ids(context({ annotationsOn: true }));

    expect([off.includes("annotations"), on.includes("annotations")]).toEqual([false, true]);
  });

  test("Logs and Config show once they are loaded", () => {
    const tabs = ids(context({ logsLines: 3, configLoaded: true }));

    expect(tabs.slice(-2)).toEqual(["logs", "config"]);
  });
});
