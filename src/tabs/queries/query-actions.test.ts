import { describe, expect, test } from "vite-plus/test";

import { createApi } from "~/api.ts";
import { createStore } from "~/store/create-store.ts";
import { createQueryActions } from "~/tabs/queries/query-actions.ts";
import { memoryStorage } from "~/testing/bar.tsx";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function setup(answer: () => Promise<Response> | Response) {
  const urls: string[] = [];
  const send = async (url: string) => {
    urls.push(url);
    return answer();
  };
  const store = createStore({ storage: memoryStorage() });
  store.state.selected = 7;
  const actions = createQueryActions(store, createApi(send, "/_debugbar"));
  return { store, actions, urls };
}

describe("explaining a query", () => {
  test("asks for the plan of that query and keeps it", async () => {
    const { store, actions, urls } = setup(() => json({ plan: ["Seq Scan"] }));

    await actions.toggleExplain(2);

    expect(urls).toEqual(["/_debugbar/requests/7/queries/2/explain"]);
    expect(store.state.explains.get("7:2")).toEqual({ plan: ["Seq Scan"] });
  });

  test("shows loading until the answer comes", async () => {
    let release = () => {};
    const { store, actions } = setup(
      () => new Promise((resolve) => (release = () => resolve(json({ plan: [] })))),
    );

    const pending = actions.toggleExplain(0);

    expect(store.state.explains.get("7:0")).toEqual({ loading: true });
    release();
    await pending;
  });

  test("a second click closes the plan", async () => {
    const { store, actions } = setup(() => json({ plan: ["Seq Scan"] }));
    await actions.toggleExplain(0);

    await actions.toggleExplain(0);

    expect(store.state.explains.has("7:0")).toBe(false);
  });

  test("a click while it loads asks nothing more and keeps loading", async () => {
    let release = () => {};
    const { store, actions, urls } = setup(
      () => new Promise((resolve) => (release = () => resolve(json({ plan: [] })))),
    );
    const first = actions.toggleExplain(0);

    await actions.toggleExplain(0);

    expect(store.state.explains.get("7:0")).toEqual({ loading: true });
    release();
    await first;
    expect(urls).toHaveLength(1);
  });

  test("an answer that is not JSON becomes an error text", async () => {
    const { store, actions } = setup(() => new Response("<html>oops</html>"));

    await actions.toggleExplain(0);

    expect(store.state.explains.get("7:0")).toEqual({ error: "Explain failed (200)." });
  });

  test("a network error becomes an error text", async () => {
    const { store, actions } = setup(() => Promise.reject(new Error("offline")));

    await actions.toggleExplain(0);

    expect(store.state.explains.get("7:0")).toEqual({ error: "Explain failed (network error)." });
  });
});

describe("running a query", () => {
  test("asks for the rows of that query and keeps them", async () => {
    const { store, actions, urls } = setup(() => json({ columns: ["id"], rows: [[1]] }));

    await actions.toggleRows(3);

    expect(urls).toEqual(["/_debugbar/requests/7/queries/3/result"]);
    expect(store.state.results.get("7:3")).toEqual({ columns: ["id"], rows: [[1]] });
  });

  test("a refused query keeps the message of the server", async () => {
    const { store, actions } = setup(() => json({ message: "Only select is allowed." }, 403));

    await actions.toggleRows(0);

    expect(store.state.results.get("7:0")).toEqual({ error: "Only select is allowed." });
  });

  test("a second click hides the rows", async () => {
    const { store, actions } = setup(() => json({ columns: [], rows: [] }));
    await actions.toggleRows(0);

    await actions.toggleRows(0);

    expect(store.state.results.has("7:0")).toBe(false);
  });
});
