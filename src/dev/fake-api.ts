import { apiFor, entries, type DebugRecord } from "~/dev/records.ts";

export type Mode = "ok" | "slow" | "failing";

export const prefix = "/_debugbar";

export function bootFor(name: string) {
  const { language, record, features } = entries[name];
  return {
    id: record.id,
    editor: "vscode",
    root: "/app",
    prefix,
    stacked: [],
    features,
    ...(language ? { language } : {}),
  };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function summary(record: DebugRecord) {
  const { id, kind, time_ms, method, uri, status, duration_ms, ip } = record;
  return {
    id,
    kind,
    time_ms,
    method,
    uri,
    status,
    duration_ms,
    ip,
    queries: record.queries.length,
    messages: record.messages.length,
    exceptions: record.activity.filter((item) => item.kind === "exceptions").length,
  };
}

const markdown = (items: { note: string; path: string; selector: string }[]) =>
  items.map((item) => `- ${item.note} (${item.path} ${item.selector})`).join("\n");

export function createFakeApi(
  name: string,
  mode: Mode,
  original: typeof fetch,
  origin: string,
  delayMs = 1500,
) {
  const api = apiFor(name);
  const all = Object.values(entries).map((entry) => entry.record);
  const siblings = Object.values(entries)
    .filter((entry) => entry.language === entries[name].language)
    .map((entry) => entry.record);
  let nextId = 1700000000000900;

  function annotations(
    method: string,
    id: string | undefined,
    query: URLSearchParams,
    body: Record<string, unknown>,
  ) {
    const list = api.annotations as Record<string, unknown>[];
    if (method === "GET") {
      if (query.get("format") === "markdown") {
        const only = query.get("id");
        const picked = list.filter((item) =>
          only ? String(item.id) === only : item.status === "pending",
        );
        return new Response(markdown(picked as never), {
          headers: { "content-type": "text/plain" },
        });
      }
      return json(list);
    }
    if (method === "POST") {
      const created = {
        id: nextId++,
        status: "pending",
        created_ms: Date.now(),
        resolved_ms: null,
        ...body,
      };
      list.push(created);
      return json(created);
    }
    const index = list.findIndex((item) => String(item.id) === id);
    if (index < 0) return json({ message: "Not found." }, 404);
    if (method === "DELETE") list.splice(index, 1);
    else
      list[index] = {
        ...list[index],
        ...body,
        ...(body.status === "resolved" ? { resolved_ms: Date.now() } : {}),
      };
    return json({});
  }

  function answer(
    method: string,
    path: string,
    query: URLSearchParams,
    body: Record<string, unknown>,
  ): Response {
    if (path.startsWith("/annotations"))
      return annotations(method, path.split("/")[2], query, body);
    if (path === "/logs") return json(api.logs);
    if (path === "/config") return json(api.config);
    if (path === "/cache") return json({ forgotten: true });
    if (path === "/requests" && method === "DELETE") return json({});
    if (path === "/requests") {
      const limit = Number(query.get("limit") ?? 50);
      const offset = Number(query.get("offset") ?? 0);
      const method_ = query.get("method");
      const kind = query.get("kind");
      const uri = query.get("uri")?.replaceAll("*", "");
      const rows = siblings
        .filter(
          (record) =>
            (!method_ || record.method === method_) &&
            (!kind || record.kind === kind) &&
            (!uri || record.uri.includes(uri)),
        )
        .sort((a, b) => b.id - a.id)
        .map(summary);
      return json(rows.slice(offset, offset + limit));
    }
    const match = /^\/requests\/(\d+)(?:\/queries\/\d+\/(explain|result))?$/.exec(path);
    if (!match) return json({ message: "Not found." }, 404);
    const record = all.find((item) => String(item.id) === match[1]);
    if (!record) return json({ message: "Not found." }, 404);
    if (match[2] === "explain")
      return json({
        plan: ["Seq Scan on orders  (cost=0.00..1.00 rows=1 width=4)", "  Filter: (id = 1)"],
      });
    if (match[2] === "result") return json({ columns: ["id"], rows: [[1]] });
    return json(record);
  }

  return async function fakeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const url = new URL(input instanceof Request ? input.url : String(input), origin);
    if (
      url.origin !== origin ||
      (!url.pathname.startsWith(`${prefix}/`) && url.pathname !== prefix)
    )
      return original(input, init);
    if (mode === "slow") await new Promise((resolve) => setTimeout(resolve, delayMs));
    if (mode === "failing") return json({ message: "The fake API is failing." }, 500);
    const body =
      typeof init?.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : {};
    return answer(
      (init?.method ?? "GET").toUpperCase(),
      url.pathname.slice(prefix.length),
      url.searchParams,
      body,
    );
  };
}

export function installFakeApi(name: string, mode: Mode) {
  const boot = bootFor(name);
  (window as { __debugbar?: unknown }).__debugbar = boot;
  window.fetch = createFakeApi(name, mode, window.fetch.bind(window), location.origin);
  return boot;
}
