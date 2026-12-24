import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { createApi } from "~/api.ts";
import { createHistory } from "~/history.ts";
import { createStore } from "~/store/create-store.ts";
import { aRecord, memoryStorage } from "~/testing/bar.tsx";

type Reply = Response | (() => Response | Promise<Response>);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function setup(replies: Reply[] = []) {
  const calls: { url: string; method: string }[] = [];
  const queue = [...replies];
  const send = async (url: string, init?: RequestInit) => {
    calls.push({ url, method: init?.method ?? "GET" });
    const next = queue.shift() ?? json([]);
    return typeof next === "function" ? next() : next;
  };
  const store = createStore({ storage: memoryStorage() });
  const tracked: [number, boolean | undefined][] = [];
  const track = async (id: number, force?: boolean) => void tracked.push([id, force]);
  const history = createHistory({
    store,
    api: createApi(send, "/_debugbar", () => "token"),
    track,
    pathname: () => "/orders",
  });
  return { store, history, calls, tracked };
}

const page = (from: number, count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: from - index }));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("opening the menu", () => {
  test("opens, clears the search and makes the selected request active", async () => {
    const { store, history } = setup([json([{ id: 3 }, { id: 2 }])]);
    store.state.selected = 2;
    store.state.menuQuery = "old";

    await history.open();

    expect([store.state.menu, store.state.menuQuery, store.state.active]).toEqual([true, "", 2]);
  });

  test("asks the server for the first page", async () => {
    const { history, calls } = setup([json([])]);

    await history.open();

    expect(calls.map((call) => call.url)).toEqual(["/_debugbar/requests?limit=50&offset=0"]);
  });

  test("keeps what the server sent", async () => {
    const { store, history } = setup([json([{ id: 3 }, { id: 2 }])]);

    await history.open();

    expect(store.state.history.items).toEqual([{ id: 3 }, { id: 2 }]);
  });

  test("makes the first row active when the selected request is not in the list", async () => {
    const { store, history } = setup([json([{ id: 3 }, { id: 2 }])]);
    store.state.selected = 9;

    await history.open();

    expect(store.state.active).toBe(3);
  });

  test("shows loading while the server answers", async () => {
    const { store, history } = setup([() => new Promise<Response>(() => {})]);

    void history.open();

    expect(store.state.history.loading).toBe(true);
  });
});

describe("paging", () => {
  test("a full page says there is more", async () => {
    const { store, history } = setup([json(page(100, 50))]);

    await history.load();

    expect(store.state.history.more).toBe(true);
  });

  test("a short page says there is no more", async () => {
    const { store, history } = setup([json(page(100, 3))]);

    await history.load();

    expect(store.state.history.more).toBe(false);
  });

  test("loading more asks from the end of the list and adds to it", async () => {
    const { store, history, calls } = setup([json(page(100, 50)), json([{ id: 1 }])]);
    await history.load();

    await history.load(true);

    expect(calls[1].url).toBe("/_debugbar/requests?limit=50&offset=50");
    expect(store.state.history.items).toHaveLength(51);
  });

  test("an older answer does not replace a newer one", async () => {
    let release: (response: Response) => void = () => {};
    const slow = () => new Promise<Response>((resolve) => (release = resolve));
    const { store, history } = setup([slow, json([{ id: 7 }])]);
    const first = history.load();

    await history.load();
    release(json([{ id: 1 }]));
    await first;

    expect(store.state.history.items).toEqual([{ id: 7 }]);
  });
});

describe("errors", () => {
  test("403 means the history is forbidden", async () => {
    const { store, history } = setup([json({}, 403)]);

    await history.load();

    expect(store.state.history.error).toBe("forbidden");
  });

  test("another error status means the history failed", async () => {
    const { store, history } = setup([json({}, 500)]);

    await history.load();

    expect(store.state.history.error).toBe("failed");
  });

  test("a network error means the history failed", async () => {
    const { store, history } = setup([
      () => {
        throw new Error("offline");
      },
    ]);

    await history.load();

    expect([store.state.history.error, store.state.history.loading]).toEqual(["failed", false]);
  });

  test("an answer that is not JSON means the history failed", async () => {
    const { store, history } = setup([new Response("<html>oops</html>")]);

    await history.load();

    expect([store.state.history.error, store.state.history.loading]).toEqual(["failed", false]);
  });

  test("a new load clears an earlier error", async () => {
    const { store, history } = setup([json({}, 500), json([])]);
    await history.load();

    await history.load();

    expect(store.state.history.error).toBeNull();
  });
});

describe("choosing a request", () => {
  test("a request already known is selected and the menu closes", () => {
    const { store, history, tracked } = setup();
    store.state.records.set(5, aRecord());
    store.state.menu = true;

    void history.choose(5);

    expect([store.state.selected, store.state.menu, tracked]).toEqual([5, false, []]);
  });

  test("a request not known yet is tracked and forced to show", () => {
    const { store, history, tracked } = setup();
    store.state.menu = true;

    void history.choose(8);

    expect([store.state.menu, tracked]).toEqual([false, [[8, true]]]);
  });
});

describe("moving", () => {
  test("down moves to the next row of the history", async () => {
    const { store, history } = setup([json([{ id: 3 }, { id: 2 }, { id: 1 }])]);
    await history.open();

    history.move(1);

    expect(store.state.active).toBe(2);
  });

  test("end moves to the last row", async () => {
    const { store, history } = setup([json([{ id: 3 }, { id: 2 }, { id: 1 }])]);
    await history.open();

    history.move("last");

    expect(store.state.active).toBe(1);
  });
});

describe("searching", () => {
  test("typing asks the server once, after a short pause", async () => {
    const { history, calls } = setup([json([])]);

    history.setQuery("s");
    history.setQuery("sh");
    await vi.advanceTimersByTimeAsync(250);

    expect(calls.map((call) => call.url)).toEqual([
      "/_debugbar/requests?limit=50&offset=0&uri=*sh*",
    ]);
  });

  test("an IP filter asks the server after a short pause", async () => {
    const { history, calls } = setup([json([])]);

    history.setIp("10.0.0.1");
    await vi.advanceTimersByTimeAsync(250);

    expect(calls[0].url).toBe("/_debugbar/requests?limit=50&offset=0&ip=10.0.0.1");
  });

  test("choosing a method asks the server at once", async () => {
    const { history, calls } = setup([json([])]);

    await history.setMethod("POST");

    expect(calls[0].url).toBe("/_debugbar/requests?limit=50&offset=0&method=POST");
  });

  test("this page asks for the current path and toggles back", async () => {
    const { store, history, calls } = setup([json([]), json([])]);

    await history.toggleHere();
    await history.toggleHere();

    expect(calls.map((call) => call.url)).toEqual([
      "/_debugbar/requests?limit=50&offset=0&uri=%2Forders",
      "/_debugbar/requests?limit=50&offset=0",
    ]);
    expect(store.state.history.here).toBe(false);
  });
});

describe("clearing the history", () => {
  test("the first click only asks to confirm", async () => {
    const { store, history, calls } = setup();

    await history.clear();

    expect([store.state.history.confirmClear, calls]).toEqual([true, []]);
  });

  test("the question goes away after three seconds", async () => {
    const { store, history } = setup();
    await history.clear();

    await vi.advanceTimersByTimeAsync(3100);

    expect(store.state.history.confirmClear).toBe(false);
  });

  test("the second click deletes the history on the server", async () => {
    const { history, calls } = setup([json({})]);
    await history.clear();

    await history.clear();

    expect(calls).toEqual([{ url: "/_debugbar/requests", method: "DELETE" }]);
  });

  test("keeps only the selected request and empties the list", async () => {
    const { store, history } = setup([json({})]);
    store.state.records.set(1, aRecord());
    store.state.records.set(2, aRecord());
    store.state.order = [1, 2];
    store.state.selected = 2;
    store.state.history = { ...store.state.history, items: [{ id: 1 }], more: true };
    await history.clear();

    await history.clear();

    expect([store.state.order, [...store.state.records.keys()], store.state.history.items]).toEqual(
      [[2], [2], []],
    );
  });

  test("a refusal makes the history forbidden and keeps the records", async () => {
    const { store, history } = setup([json({}, 403)]);
    store.state.records.set(1, aRecord());
    store.state.order = [1, 2];
    await history.clear();

    await history.clear();

    expect([store.state.history.error, store.state.order]).toEqual(["forbidden", [1, 2]]);
  });
});
