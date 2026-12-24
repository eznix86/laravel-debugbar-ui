import { describe, expect, test } from "vite-plus/test";

import { createApi } from "~/api.ts";
import { loadExtra, unavailableKey } from "~/extras.ts";
import { barWith, memoryStorage } from "~/testing/bar.tsx";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function barAnswering(response: Response, options: Parameters<typeof barWith>[0] = {}) {
  const urls: string[] = [];
  const send = async (url: string) => {
    urls.push(url);
    return response.clone();
  };
  return { ...barWith({ ...options, api: createApi(send, "/_debugbar") }), urls };
}

describe("loading the logs", () => {
  test("keeps the answer in the store", async () => {
    const { bar } = barAnswering(json({ file: "app.log", lines: ["one"] }));

    await loadExtra("logs", bar, memoryStorage());

    expect(bar.store.state.logs).toEqual({ file: "app.log", lines: ["one"] });
  });

  test("tells the listeners about the new data", async () => {
    const { bar } = barAnswering(json({ file: "app.log", lines: [] }));
    let calls = 0;
    bar.store.subscribe(() => (calls += 1));

    await loadExtra("logs", bar, memoryStorage());

    expect(calls).toBe(1);
  });

  test("a failed answer leaves no logs", async () => {
    const { bar } = barAnswering(json({}, 500));

    await loadExtra("logs", bar, memoryStorage());

    expect(bar.store.state.logs).toBeNull();
  });

  test("an answer that is not JSON leaves no logs and does not throw", async () => {
    const { bar } = barAnswering(new Response("<html>oops</html>"));

    const load = loadExtra("logs", bar, memoryStorage());

    await expect(load).resolves.toBeUndefined();
    expect(bar.store.state.logs).toBeNull();
  });

  test("does not ask when the package switched the feature off", async () => {
    const { bar, urls } = barAnswering(json({}), { sent: { logs: false } });

    await loadExtra("logs", bar, memoryStorage());

    expect(urls).toEqual([]);
  });
});

describe("an answer that says not allowed or not found", () => {
  test.each([403, 404])("%i is remembered for the session", async (status) => {
    const { bar } = barAnswering(json({}, status));
    const session = memoryStorage();

    await loadExtra("config", bar, session);

    expect(session.getItem(unavailableKey)).toBe('["config"]');
  });

  test("is not asked again when the page sent no features", async () => {
    const { bar, urls } = barAnswering(json({ lines: [] }));
    const session = memoryStorage({ [unavailableKey]: '["config"]' });

    await loadExtra("config", bar, session);

    expect(urls).toEqual([]);
  });

  test("is asked again when the package sent its features", async () => {
    const { bar, urls } = barAnswering(json({ lines: [] }), { boot: { features: {} } });
    const session = memoryStorage({ [unavailableKey]: '["config"]' });

    await loadExtra("config", bar, session);

    expect(urls).toEqual(["/_debugbar/config"]);
  });
});
