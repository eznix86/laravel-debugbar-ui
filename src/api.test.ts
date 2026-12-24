import { describe, expect, test } from "vite-plus/test";

import { createApi, prefixOf, readJson, xsrfToken } from "~/api.ts";

type Call = { url: string; init?: RequestInit };

function fakeSend(respond: () => Response | Promise<Response>) {
  const calls: Call[] = [];
  const send = async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    return respond();
  };
  return { send, calls };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("the prefix", () => {
  test.each([
    [{ prefix: "/_debugbar/" }, "/_debugbar"],
    [{ prefix: "/tools/bar" }, "/tools/bar"],
    [{}, "/_debugbar"],
  ])("%j gives %s", (boot, prefix) => {
    expect(prefixOf(boot)).toBe(prefix);
  });
});

describe("reading JSON", () => {
  test("gives the parsed body", async () => {
    const body = await readJson(json({ id: 1 }));

    expect(body).toEqual({ id: 1 });
  });

  test("gives null for a body that is not JSON", async () => {
    const body = await readJson(new Response("<html>oops</html>"));

    expect(body).toBeNull();
  });
});

describe("the xsrf token", () => {
  test("is read and decoded from the cookies", () => {
    const token = xsrfToken("a=1; XSRF-TOKEN=ab%3Dcd; b=2");

    expect(token).toBe("ab=cd");
  });

  test("is empty when there is no cookie", () => {
    expect(xsrfToken("a=1")).toBe("");
  });
});

describe("the extra data", () => {
  test("is asked from the prefix as JSON", async () => {
    const { send, calls } = fakeSend(() => json({}));

    await createApi(send, "/_debugbar").extra("logs");

    expect(calls).toEqual([
      { url: "/_debugbar/logs", init: { headers: { Accept: "application/json" } } },
    ]);
  });

  test("is null when the request fails", async () => {
    const send = () => Promise.reject(new Error("offline"));

    const response = await createApi(send, "/_debugbar").extra("config");

    expect(response).toBeNull();
  });
});

describe("forgetting a cache key", () => {
  test("sends a DELETE with the key and the store", async () => {
    const { send, calls } = fakeSend(() => json({ forgotten: true }));

    await createApi(send, "/_debugbar", () => "token").forget("redis", "user:1");

    expect(calls[0].url).toBe("/_debugbar/cache?key=user%3A1&store=redis");
    expect(calls[0].init).toEqual({
      method: "DELETE",
      headers: { Accept: "application/json", "X-XSRF-TOKEN": "token" },
    });
  });

  test("leaves the store out when there is none", async () => {
    const { send, calls } = fakeSend(() => json({ forgotten: true }));

    await createApi(send, "/_debugbar", () => "token").forget("", "user:1");

    expect(calls[0].url).toBe("/_debugbar/cache?key=user%3A1");
  });

  test.each([
    [json({ forgotten: true }), true],
    [json({ forgotten: false }), false],
    [new Response("<html>oops</html>"), false],
    [json({}, 403), "Not allowed"],
    [json({}, 500), "Failed"],
  ])("answer %#", async (response, expected) => {
    const { send } = fakeSend(() => response.clone());

    const result = await createApi(send, "/_debugbar", () => "token").forget("", "k");

    expect(result).toBe(expected);
  });

  test("a failed request reads Failed", async () => {
    const send = () => Promise.reject(new Error("offline"));

    const result = await createApi(send, "/_debugbar", () => "token").forget("", "k");

    expect(result).toBe("Failed");
  });
});

describe("the request history", () => {
  test("a record is asked by its id as JSON", async () => {
    const { send, calls } = fakeSend(() => json({}));

    await createApi(send, "/_debugbar").record(42);

    expect(calls).toEqual([
      { url: "/_debugbar/requests/42", init: { headers: { Accept: "application/json" } } },
    ]);
  });

  test("the list is asked with the filters in the address", async () => {
    const { send, calls } = fakeSend(() => json([]));

    await createApi(send, "/_debugbar").history(new URLSearchParams({ limit: "50", offset: "0" }));

    expect(calls[0].url).toBe("/_debugbar/requests?limit=50&offset=0");
  });

  test("the list with no filters has no question mark", async () => {
    const { send, calls } = fakeSend(() => json([]));

    await createApi(send, "/_debugbar").history();

    expect(calls[0].url).toBe("/_debugbar/requests");
  });

  test("a network failure on the list gives null", async () => {
    const send = async () => {
      throw new Error("offline");
    };

    const response = await createApi(send, "/_debugbar").history();

    expect(response).toBeNull();
  });

  test("clearing the history sends a DELETE with the token", async () => {
    const { send, calls } = fakeSend(() => json({}));

    await createApi(send, "/_debugbar", () => "token").clearHistory();

    expect(calls[0]).toEqual({
      url: "/_debugbar/requests",
      init: {
        method: "DELETE",
        headers: { Accept: "application/json", "X-XSRF-TOKEN": "token" },
      },
    });
  });

  test("a network failure on clearing gives null", async () => {
    const send = async () => {
      throw new Error("offline");
    };

    const response = await createApi(send, "/_debugbar", () => "").clearHistory();

    expect(response).toBeNull();
  });
});

describe("the annotations", () => {
  const api = (respond: () => Response | Promise<Response> = () => json([])) => {
    const { send, calls } = fakeSend(respond);
    return { api: createApi(send, "/_debugbar", () => "token"), calls };
  };

  test("the list is asked with the token", async () => {
    const { api: bar, calls } = api();

    await bar.annotations();

    expect(calls).toEqual([
      {
        url: "/_debugbar/annotations",
        init: {
          method: "GET",
          headers: { Accept: "application/json", "X-XSRF-TOKEN": "token" },
          body: undefined,
        },
      },
    ]);
  });

  test("the markdown of all pending notes is asked in the address", async () => {
    const { api: bar, calls } = api();

    await bar.annotationsMarkdown();

    expect(calls[0].url).toBe("/_debugbar/annotations?format=markdown");
  });

  test("the markdown of one note is asked by its id", async () => {
    const { api: bar, calls } = api();

    await bar.annotationsMarkdown(7);

    expect(calls[0].url).toBe("/_debugbar/annotations?format=markdown&id=7");
  });

  test("a new note is posted as JSON", async () => {
    const { api: bar, calls } = api();

    await bar.createAnnotation({ note: "Bigger" });

    expect(calls[0]).toEqual({
      url: "/_debugbar/annotations",
      init: {
        method: "POST",
        headers: {
          Accept: "application/json",
          "X-XSRF-TOKEN": "token",
          "Content-Type": "application/json",
        },
        body: '{"note":"Bigger"}',
      },
    });
  });

  test("a change is patched on the address of the note", async () => {
    const { api: bar, calls } = api();

    await bar.updateAnnotation(7, { status: "resolved" });

    expect([calls[0].url, calls[0].init?.method, calls[0].init?.body]).toEqual([
      "/_debugbar/annotations/7",
      "PATCH",
      '{"status":"resolved"}',
    ]);
  });

  test("a note is deleted on its address", async () => {
    const { api: bar, calls } = api();

    await bar.deleteAnnotation(7);

    expect([calls[0].url, calls[0].init?.method]).toEqual(["/_debugbar/annotations/7", "DELETE"]);
  });

  test("every call gives null when the request fails", async () => {
    const send = () => Promise.reject(new Error("offline"));
    const bar = createApi(send, "/_debugbar", () => "token");

    const answers = await Promise.all([
      bar.annotations(),
      bar.annotationsMarkdown(),
      bar.createAnnotation({}),
      bar.updateAnnotation(1, {}),
      bar.deleteAnnotation(1),
    ]);

    expect(answers).toEqual([null, null, null, null, null]);
  });
});

describe("explaining and running a query", () => {
  test("explain reads the plan lines", async () => {
    const { send } = fakeSend(() => json({ plan: ["Seq Scan", "  Filter: (id = 1)"] }));

    const plan = await createApi(send, "/_debugbar").explain(7, 2);

    expect(plan).toEqual({ plan: ["Seq Scan", "  Filter: (id = 1)"] });
  });

  test("explain asks for the right address with a JSON header", async () => {
    const { send, calls } = fakeSend(() => json({ plan: [] }));

    await createApi(send, "/_debugbar").explain(7, 2);

    expect(calls).toEqual([
      {
        url: "/_debugbar/requests/7/queries/2/explain",
        init: { headers: { Accept: "application/json" } },
      },
    ]);
  });

  test("explain gives the message of a refused request", async () => {
    const { send } = fakeSend(() => json({ message: "Not allowed." }, 403));

    const plan = await createApi(send, "/_debugbar").explain(7, 2);

    expect(plan).toEqual({ error: "Not allowed." });
  });

  test("explain names the status when the answer has no message", async () => {
    const { send } = fakeSend(() => new Response("<html>oops</html>", { status: 502 }));

    const plan = await createApi(send, "/_debugbar").explain(7, 2);

    expect(plan).toEqual({ error: "Explain failed (502)." });
  });

  test("explain treats a good answer that is not JSON as an error", async () => {
    const { send } = fakeSend(() => new Response("<html>oops</html>"));

    const plan = await createApi(send, "/_debugbar").explain(7, 2);

    expect(plan).toEqual({ error: "Explain failed (200)." });
  });

  test("explain does not throw when the network fails", async () => {
    const send = () => Promise.reject(new Error("offline"));

    const plan = await createApi(send, "/_debugbar").explain(7, 2);

    expect(plan).toEqual({ error: "Explain failed (network error)." });
  });

  test("the rows come with their columns", async () => {
    const { send } = fakeSend(() => json({ columns: ["id", "name"], rows: [[1, "a"]] }));

    const rows = await createApi(send, "/_debugbar").queryRows(7, 0);

    expect(rows).toEqual({ columns: ["id", "name"], rows: [[1, "a"]] });
  });

  test("running a query that fails shows the status", async () => {
    const { send } = fakeSend(() => new Response("oops", { status: 500 }));

    const rows = await createApi(send, "/_debugbar").queryRows(7, 0);

    expect(rows).toEqual({ error: "The query could not run (500)." });
  });

  test("running a query does not throw when the network fails", async () => {
    const send = () => Promise.reject(new Error("offline"));

    const rows = await createApi(send, "/_debugbar").queryRows(7, 0);

    expect(rows).toEqual({ error: "The query could not run (network error)." });
  });
});
