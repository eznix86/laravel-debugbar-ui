import { describe, expect, test } from "vite-plus/test";

import { createApi } from "~/api.ts";
import { createStore } from "~/store/create-store.ts";
import { createPoller, createTracker, watchRequests } from "~/tracking.ts";
import { aRecord, memoryStorage } from "~/testing/bar.tsx";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function setup(answer: (url: string) => Response | Promise<Response> = () => json(aRecord())) {
  const urls: string[] = [];
  const send = async (url: string) => {
    urls.push(url);
    return answer(url);
  };
  const store = createStore({ storage: memoryStorage(), page: 0 });
  const api = createApi(send, "/_debugbar");
  return { store, api, urls, track: createTracker(store, api) };
}

describe("tracking a request", () => {
  test("keeps the ids in order and shows the newest one while auto show is on", async () => {
    const { store, track } = setup();

    await track(7);
    await track(3);

    expect([store.state.order, store.state.selected]).toEqual([[3, 7], 3]);
  });

  test("fetches the record and keeps it", async () => {
    const { store, track, urls } = setup(() => json(aRecord([], { uri: "/cart" })));

    await track(7);

    expect(urls).toEqual(["/_debugbar/requests/7"]);
    expect(store.state.records.get(7)).toMatchObject({ uri: "/cart" });
  });

  test("an id already known is ignored", async () => {
    const { track, urls } = setup();

    await track(7);
    await track(7);

    expect(urls).toHaveLength(1);
  });

  test("an empty id is ignored", async () => {
    const { store, track } = setup();

    await track(0);

    expect(store.state.order).toEqual([]);
  });

  test("a later request is not shown when auto show is off", async () => {
    const { store, track } = setup();
    store.state.autoShow = false;
    await track(1);

    await track(2);

    expect(store.state.selected).toBe(1);
  });

  test("a forced request is shown even when auto show is off", async () => {
    const { store, track } = setup();
    store.state.autoShow = false;
    await track(1);

    await track(2, true);

    expect(store.state.selected).toBe(2);
  });

  test("a refused record is kept as missing with its status", async () => {
    const { store, track } = setup(() => json({}, 403));

    await track(7);

    expect(store.state.records.get(7)).toEqual({ missing: 403 });
  });

  test("a request that fails on the network is kept as missing with status 0", async () => {
    const { store, track } = setup(() => Promise.reject(new Error("offline")));

    await track(7);

    expect(store.state.records.get(7)).toEqual({ missing: 0 });
  });

  test("an answer that is not JSON is kept as missing with status 0", async () => {
    const { store, track } = setup(() => new Response("<html>oops</html>"));

    await track(7);

    expect(store.state.records.get(7)).toEqual({ missing: 0 });
  });

  test("a failed request does not reject to the caller", async () => {
    const { track } = setup(() => Promise.reject(new Error("offline")));

    const done = track(7);

    await expect(done).resolves.toBeUndefined();
  });

  test("tells the listeners when a request could not be loaded", async () => {
    const { store, track } = setup(() => Promise.reject(new Error("offline")));
    let calls = 0;
    store.subscribe(() => (calls += 1));

    await track(7);

    expect(calls).toBe(2);
  });

  test("an Inertia page request becomes the page for annotations", async () => {
    const { store, track } = setup(() => json(aRecord([], { inertia_component: "Orders/Index" })));

    await track(9);

    expect(store.state.page).toBe(9);
  });

  test("a request that is not an Inertia page leaves the page as it was", async () => {
    const { store, track } = setup();

    await track(9);

    expect(store.state.page).toBe(0);
  });
});

describe("watching requests", () => {
  test("a fetch answer with a debugbar id is tracked", async () => {
    const tracked: number[] = [];
    const target = {
      fetch: async () => new Response("", { headers: { "x-debugbar-id": "12" } }),
      XMLHttpRequest: class {
        addEventListener() {}
        getResponseHeader() {
          return null;
        }
        open() {}
      },
    } as unknown as Parameters<typeof watchRequests>[1];
    watchRequests(async (id) => void tracked.push(id), target);

    await target?.fetch("/api");

    expect(tracked).toEqual([12]);
  });

  test("a fetch answer without a debugbar id is tracked as 0, which is ignored", async () => {
    const tracked: number[] = [];
    const target = {
      fetch: async () => new Response(""),
      XMLHttpRequest: class {
        addEventListener() {}
        open() {}
      },
    } as unknown as Parameters<typeof watchRequests>[1];
    watchRequests(async (id) => void tracked.push(id), target);

    await target?.fetch("/api");

    expect(tracked).toEqual([0]);
  });
});

describe("polling", () => {
  const summaries = (...ids: number[]) => json(ids.map((id) => ({ id })));

  test("does nothing when polling is off", async () => {
    const { store, api, urls } = setup(() => summaries(5));
    store.state.poll = false;

    await createPoller(
      store,
      api,
      {},
      async () => {},
      () => true,
    )();

    expect(urls).toEqual([]);
  });

  test("does nothing while the page is hidden", async () => {
    const { store, api, urls } = setup(() => summaries(5));
    store.state.poll = true;

    await createPoller(
      store,
      api,
      {},
      async () => {},
      () => false,
    )();

    expect(urls).toEqual([]);
  });

  test("tracks the newer requests, oldest first", async () => {
    const { store, api } = setup(() => summaries(9, 7, 3));
    store.state.poll = true;
    store.state.order = [5];
    const tracked: number[] = [];

    await createPoller(
      store,
      api,
      { id: 4 },
      async (id) => void tracked.push(id),
      () => true,
    )();

    expect(tracked).toEqual([7, 9]);
  });

  test("ignores an answer that is not JSON", async () => {
    const { store, api } = setup(() => new Response("<html>oops</html>"));
    store.state.poll = true;
    const tracked: number[] = [];
    const poll = createPoller(
      store,
      api,
      {},
      async (id) => void tracked.push(id),
      () => true,
    );

    await expect(poll()).resolves.toBeUndefined();

    expect(tracked).toEqual([]);
  });

  test("ignores an answer that is not a list", async () => {
    const { store, api } = setup(() => json({ message: "no" }));
    store.state.poll = true;
    const tracked: number[] = [];
    const poll = createPoller(
      store,
      api,
      {},
      async (id) => void tracked.push(id),
      () => true,
    );

    await expect(poll()).resolves.toBeUndefined();

    expect(tracked).toEqual([]);
  });

  test("ignores an error answer", async () => {
    const { store, api } = setup(() => json({}, 500));
    store.state.poll = true;
    const tracked: number[] = [];

    await createPoller(
      store,
      api,
      {},
      async (id) => void tracked.push(id),
      () => true,
    )();

    expect(tracked).toEqual([]);
  });
});
