import { describe, expect, test } from "vite-plus/test";

import { memoryStorage } from "~/testing/bar.tsx";
import { createStore } from "~/store/create-store.ts";

const today = {
  view: "open",
  tab: "queries",
  height: 420,
  theme: "dark",
  icon: { bottom: "left", left: "top", right: "bottom" },
  dock: "left",
  width: 500,
  editor: "zed",
  hideEmpty: true,
  fullscreen: false,
  autoShow: false,
  poll: true,
  sortQueries: "duration",
  formatSql: true,
  zoom: 4,
  timelineNames: 240,
};

const withSaved = (saved: unknown) =>
  createStore({ storage: memoryStorage({ "laravel-debugbar": JSON.stringify(saved) }) });

describe("saved settings", () => {
  test("a record saved today loads field by field", () => {
    const store = withSaved(today);

    expect(store.state).toMatchObject(today);
  });

  test("nothing saved gives the defaults", () => {
    const store = createStore({ storage: memoryStorage() });

    expect(store.state).toMatchObject({
      view: "collapsed",
      tab: "request",
      height: 300,
      width: 440,
      dock: "bottom",
      theme: "system",
      editor: null,
      autoShow: true,
      zoom: 1,
    });
  });

  test("an older record with open true opens the bar", () => {
    const store = withSaved({ open: true });

    expect(store.state.view).toBe("open");
  });

  test("an older record with side left puts the bottom icon on the left", () => {
    const store = withSaved({ side: "left" });

    expect(store.state.icon.bottom).toBe("left");
  });

  test("a broken record gives the defaults", () => {
    const store = createStore({ storage: memoryStorage({ "laravel-debugbar": "{nope" }) });

    expect(store.state.tab).toBe("request");
  });

  test("an unknown editor, dock or zoom falls back to the default", () => {
    const store = withSaved({ editor: "emacs", dock: "top", zoom: 3 });

    expect([store.state.editor, store.state.dock, store.state.zoom]).toEqual([null, "bottom", 1]);
  });

  test("saving writes the same keys as today", () => {
    const storage = memoryStorage({ "laravel-debugbar": JSON.stringify(today) });
    const store = createStore({ storage });

    store.save();

    expect(JSON.parse(storage.getItem("laravel-debugbar") ?? "")).toEqual(today);
  });
});

describe("reset", () => {
  test("goes back to the defaults but keeps the view", () => {
    const store = withSaved(today);

    store.reset();

    expect(store.state).toMatchObject({
      view: "open",
      tab: "request",
      dock: "bottom",
      editor: null,
    });
  });

  test("saves the defaults again", () => {
    const storage = memoryStorage({ "laravel-debugbar": JSON.stringify(today) });
    const store = createStore({ storage });

    store.reset();

    expect(JSON.parse(storage.getItem("laravel-debugbar") ?? "")).toMatchObject({
      dock: "bottom",
      height: 300,
    });
  });
});

describe("subscribe", () => {
  test("a listener hears an action", () => {
    const store = createStore({ storage: memoryStorage() });
    let heard = 0;
    store.subscribe(() => (heard += 1));

    store.setTheme("dark");

    expect(heard).toBe(1);
  });

  test("a listener that unsubscribed hears nothing", () => {
    const store = createStore({ storage: memoryStorage() });
    let heard = 0;
    const stop = store.subscribe(() => (heard += 1));
    stop();

    store.setTheme("dark");

    expect(heard).toBe(0);
  });

  test("resizing tells listeners but does not count as a content change", () => {
    const store = createStore({ storage: memoryStorage() });
    const before = store.state.revision;

    store.setHeight(250);

    expect(store.state.revision).toBe(before);
  });

  test("an action changes the content revision", () => {
    const store = createStore({ storage: memoryStorage() });
    const before = store.state.revision;

    store.setTheme("light");

    expect(store.state.revision).toBe(before + 1);
  });
});

describe("tabs", () => {
  test("clicking the open tab again collapses the bar", () => {
    const store = withSaved({ view: "open", tab: "queries" });

    store.selectTab("queries");

    expect(store.state.view).toBe("collapsed");
  });

  test("clicking another tab opens the bar on it and leaves settings", () => {
    const store = withSaved({ view: "collapsed", tab: "queries" });
    store.state.settings = true;

    store.selectTab("timeline");

    expect([store.state.view, store.state.tab, store.state.settings]).toEqual([
      "open",
      "timeline",
      false,
    ]);
  });
});

describe("remembered open state of data trees", () => {
  test("a top level path is open until it is closed", () => {
    const store = createStore({ storage: memoryStorage() });

    store.setOpen("session", false);

    expect(store.isOpen("session")).toBe(false);
  });

  test("a nested path is closed until it is opened", () => {
    const store = createStore({ storage: memoryStorage() });

    store.setOpen("session.user", true);

    expect(store.isOpen("session.user")).toBe(true);
  });
});

describe("the message filter", () => {
  test("a changed search keeps the chosen level", () => {
    const store = createStore({ storage: memoryStorage() });
    store.setFilter({ level: "WARN" });

    store.setFilter({ q: "order" });

    expect(store.state.filter).toEqual({ q: "order", level: "WARN" });
  });

  test("tells the listeners about a change", () => {
    const store = createStore({ storage: memoryStorage() });
    let calls = 0;
    store.subscribe(() => (calls += 1));

    store.setFilter({ q: "order" });

    expect(calls).toBe(1);
  });
});

describe("long messages", () => {
  test("toggling a key twice leaves it closed", () => {
    const store = createStore({ storage: memoryStorage() });

    store.toggleLongMessage("1:0");
    store.toggleLongMessage("1:0");

    expect(store.state.longMessages.has("1:0")).toBe(false);
  });

  test("toggling a key once opens it", () => {
    const store = createStore({ storage: memoryStorage() });

    store.toggleLongMessage("1:0");

    expect(store.state.longMessages.has("1:0")).toBe(true);
  });
});

describe("forgotten cache keys", () => {
  test("keeps the result for the key", () => {
    const store = createStore({ storage: memoryStorage() });

    store.setForgotten("redis\u0000user:1", true);

    expect(store.state.forgotten.get("redis\u0000user:1")).toBe(true);
  });
});

describe("the Queries tab filters", () => {
  test("the format choice is saved with the settings", () => {
    const storage = memoryStorage();
    const store = createStore({ storage });

    store.setFormatSql(true);

    expect(JSON.parse(storage.getItem("laravel-debugbar") ?? "{}")).toMatchObject({
      formatSql: true,
    });
  });

  test("duplicates only and the connection are not saved", () => {
    const storage = memoryStorage();
    const store = createStore({ storage });

    store.setOnlyDuplicates(true);
    store.setConnection("replica");

    const saved = JSON.parse(storage.getItem("laravel-debugbar") ?? "{}");
    expect(saved).not.toHaveProperty("onlyDuplicates");
    expect(saved).not.toHaveProperty("connection");
    expect([store.state.onlyDuplicates, store.state.connection]).toEqual([true, "replica"]);
  });
});

describe("a query plan and its rows", () => {
  test("a plan is kept for its key and removed with null", () => {
    const store = createStore({ storage: memoryStorage() });

    store.setExplain("1:0", { plan: ["Seq Scan"] });
    store.setExplain("1:1", { plan: ["Index Scan"] });
    store.setExplain("1:0", null);

    expect([...store.state.explains.keys()]).toEqual(["1:1"]);
  });

  test("rows are kept for their key and removed with null", () => {
    const store = createStore({ storage: memoryStorage() });

    store.setQueryRows("1:0", { columns: ["id"], rows: [[1]] });
    store.setQueryRows("1:0", null);

    expect(store.state.results.size).toBe(0);
  });

  test("a change tells the listeners", () => {
    const store = createStore({ storage: memoryStorage() });
    let heard = 0;
    store.subscribe(() => (heard += 1));

    store.setExplain("1:0", { loading: true });

    expect(heard).toBe(1);
  });
});

describe("the open groups of repeated queries", () => {
  test("a group opens at its first toggle and closes at its second", () => {
    const store = createStore({ storage: memoryStorage() });

    store.toggleGroup("1:0");
    const open = store.state.openGroups.has("1:0");
    store.toggleGroup("1:0");

    expect([open, store.state.openGroups.has("1:0")]).toEqual([true, false]);
  });

  test("the open groups are not saved", () => {
    const storage = memoryStorage();
    const store = createStore({ storage });

    store.toggleGroup("1:0");
    store.save();

    expect(storage.getItem("laravel-debugbar")).not.toContain("1:0");
  });
});

describe("the Timeline state", () => {
  test("selecting a row keeps its key, and null clears it", () => {
    const store = createStore({ storage: memoryStorage() });

    store.selectTimelineRow("1:3");
    const picked = store.state.timelineRow;
    store.selectTimelineRow(null);

    expect([picked, store.state.timelineRow]).toEqual(["1:3", null]);
  });

  test("a node closes at the first toggle and opens at the second", () => {
    const store = createStore({ storage: memoryStorage() });

    store.toggleTimelineNode("1:2");
    const closed = [...store.state.timelineClosed];
    store.toggleTimelineNode("1:2");

    expect([closed, [...store.state.timelineClosed]]).toEqual([["1:2"], []]);
  });

  test("the zoom is saved", () => {
    const storage = memoryStorage();
    createStore({ storage }).setZoom(4);

    expect(createStore({ storage }).state.zoom).toBe(4);
  });

  test("the name width is saved, and null brings back the default", () => {
    const storage = memoryStorage();
    const store = createStore({ storage });
    store.setTimelineNames(300);
    const saved = createStore({ storage }).state.timelineNames;
    store.setTimelineNames(null);

    expect([saved, createStore({ storage }).state.timelineNames]).toEqual([300, null]);
  });

  test("a scroll is remembered with its request and tells nobody", () => {
    const store = createStore({ storage: memoryStorage() });
    let told = 0;
    store.subscribe(() => (told += 1));

    store.rememberTimelineScroll(7, 120);

    expect([store.state.timelineScroll, told]).toEqual([{ id: 7, left: 120 }, 0]);
  });
});
