import { describe, expect, test } from "vite-plus/test";

import { bootFor, createFakeApi, prefix } from "~/dev/fake-api.ts";
import { entries } from "~/dev/records.ts";

const origin = "http://host.test";
const unreachable = (async () => new Response("original")) as typeof fetch;

const call = (api: typeof fetch, path: string, init?: RequestInit) =>
  api(`${origin}${prefix}${path}`, init);

describe("the fake API", () => {
  test("history lists the newest record first", async () => {
    const api = createFakeApi("rust/orders", "ok", unreachable, origin);

    const rows = (await (await call(api, "/requests")).json()) as { id: number }[];

    expect(rows[0].id).toBe(1798039197364379);
  });

  test("history honours limit and offset", async () => {
    const api = createFakeApi("rust/orders", "ok", unreachable, origin);

    const rows = (await (await call(api, "/requests?limit=2&offset=1")).json()) as { id: number }[];

    expect(rows.map((row) => row.id)).toEqual([1798039197259375, 1798039193206194]);
  });

  test("a record is returned by id", async () => {
    const api = createFakeApi("go/orders", "ok", unreachable, origin);

    const record = (await (
      await call(api, `/requests/${entries["go/orders"].record.id}`)
    ).json()) as { uri: string };

    expect(record.uri).toBe("/orders");
  });

  test("an unknown record is a 404", async () => {
    const api = createFakeApi("go/orders", "ok", unreachable, origin);

    const response = await call(api, "/requests/1");

    expect(response.status).toBe(404);
  });

  test("a saved annotation shows in the list", async () => {
    const api = createFakeApi("rust/orders", "ok", unreachable, origin);

    await call(api, "/annotations", {
      method: "POST",
      body: JSON.stringify({ note: "Fix me", path: "/orders", selector: "h1" }),
    });

    const list = (await (await call(api, "/annotations")).json()) as {
      note: string;
      status: string;
    }[];
    expect(list.map((item) => [item.note, item.status])).toEqual([
      ["The title is too small", "pending"],
      ["Fix me", "pending"],
    ]);
  });

  test("a resolved annotation changes status", async () => {
    const api = createFakeApi("rust/orders", "ok", unreachable, origin);

    await call(api, "/annotations/1700000000000101", {
      method: "PATCH",
      body: JSON.stringify({ status: "resolved" }),
    });

    const list = (await (await call(api, "/annotations")).json()) as { status: string }[];
    expect(list[0].status).toBe("resolved");
  });

  test("a deleted annotation leaves the list", async () => {
    const api = createFakeApi("rust/orders", "ok", unreachable, origin);

    await call(api, "/annotations/1700000000000101", { method: "DELETE" });

    const list = await (await call(api, "/annotations")).json();
    expect(list).toEqual([]);
  });

  test("annotations of one fake API do not leak into another", async () => {
    const first = createFakeApi("rust/orders", "ok", unreachable, origin);
    await call(first, "/annotations/1700000000000101", { method: "DELETE" });
    const second = createFakeApi("rust/orders", "ok", unreachable, origin);

    const list = (await (await call(second, "/annotations")).json()) as unknown[];

    expect(list).toHaveLength(1);
  });

  test("the failing mode answers 500", async () => {
    const api = createFakeApi("rust/orders", "failing", unreachable, origin);

    const response = await call(api, "/requests");

    expect(response.status).toBe(500);
  });

  test("the slow mode waits before it answers", async () => {
    const api = createFakeApi("rust/orders", "slow", unreachable, origin, 60);
    const start = performance.now();

    await call(api, "/requests");

    expect(performance.now() - start).toBeGreaterThanOrEqual(55);
  });

  test("a request outside the prefix goes to the real fetch", async () => {
    const api = createFakeApi("rust/orders", "failing", unreachable, origin);

    const response = await api(`${origin}/app.css`);

    expect(await response.text()).toBe("original");
  });
});

describe("the page data", () => {
  test("the empty record sends almost no features and no language", () => {
    const boot = bootFor("empty");

    expect(boot).toEqual({
      id: 1700000000000001,
      editor: "vscode",
      root: "/app",
      prefix: "/_debugbar",
      stacked: [],
      features: {},
    });
  });

  test("a Rust record sends its language", () => {
    const boot = bootFor("rust/orders");

    expect(boot.language).toBe("rust");
  });

  test("the generated record has 500 queries", () => {
    const count = entries["many-queries"].record.queries.length;

    expect(count).toBe(500);
  });
});
