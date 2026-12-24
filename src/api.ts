import type { Boot } from "~/boot.ts";

export type ExtraName = "logs" | "config";

export type Forgotten = boolean | string;

export type Failed = { error: string };

export type Explained = { plan: string[] } | Failed;

export type QueryRows = { columns: string[]; rows: unknown[][] } | Failed;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const messageOf = (data: unknown): string | null =>
  isObject(data) && typeof data.message === "string" ? data.message : null;

const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

export const prefixOf = (boot: Boot): string =>
  String(boot.prefix ?? "/_debugbar").replace(/\/$/, "");

export function xsrfToken(cookies: string = document.cookie): string {
  const cookie = cookies.split("; ").find((part) => part.startsWith("XSRF-TOKEN="));
  return cookie ? decodeURIComponent(cookie.slice("XSRF-TOKEN=".length)) : "";
}

export async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export type Send = (url: string, init?: RequestInit) => Promise<Response>;

export function createApi(send: Send, prefix: string, token: () => string = xsrfToken) {
  const accept = { Accept: "application/json" };
  const annotationRequest = (
    method: string,
    path = "",
    body: Record<string, unknown> | null = null,
  ): Promise<Response | null> =>
    send(`${prefix}/annotations${path}`, {
      method,
      headers: {
        ...accept,
        "X-XSRF-TOKEN": token(),
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    }).catch(() => null);
  return {
    record: (id: number): Promise<Response> =>
      send(`${prefix}/requests/${id}`, { headers: accept }),

    history(params?: URLSearchParams): Promise<Response | null> {
      const query = params ? `?${params}` : "";
      return send(`${prefix}/requests${query}`, { headers: accept }).catch(() => null);
    },

    clearHistory: (): Promise<Response | null> =>
      send(`${prefix}/requests`, {
        method: "DELETE",
        headers: { ...accept, "X-XSRF-TOKEN": token() },
      }).catch(() => null),

    extra: (name: ExtraName): Promise<Response | null> =>
      send(`${prefix}/${name}`, { headers: { Accept: "application/json" } }).catch(() => null),

    annotations: (): Promise<Response | null> => annotationRequest("GET"),

    annotationsMarkdown: (id?: number): Promise<Response | null> =>
      annotationRequest("GET", `?format=markdown${id === undefined ? "" : `&id=${id}`}`),

    createAnnotation: (body: Record<string, unknown>): Promise<Response | null> =>
      annotationRequest("POST", "", body),

    updateAnnotation: (id: number, body: Record<string, unknown>): Promise<Response | null> =>
      annotationRequest("PATCH", `/${id}`, body),

    deleteAnnotation: (id: number): Promise<Response | null> =>
      annotationRequest("DELETE", `/${id}`),

    async explain(id: number, index: number): Promise<Explained> {
      const response = await send(`${prefix}/requests/${id}/queries/${index}/explain`, {
        headers: accept,
      }).catch(() => null);
      const data = response ? await readJson(response) : null;
      if (response?.ok && isObject(data)) return { plan: listOf(data.plan).map(String) };
      return {
        error: messageOf(data) ?? `Explain failed (${response?.status ?? "network error"}).`,
      };
    },

    async queryRows(id: number, index: number): Promise<QueryRows> {
      const response = await send(`${prefix}/requests/${id}/queries/${index}/result`, {
        headers: accept,
      }).catch(() => null);
      const data = response ? await readJson(response) : null;
      if (response?.ok && isObject(data)) {
        return {
          columns: listOf(data.columns).map(String),
          rows: listOf(data.rows).map(listOf),
        };
      }
      return {
        error:
          messageOf(data) ?? `The query could not run (${response?.status ?? "network error"}).`,
      };
    },

    async forget(store: string, key: string): Promise<Forgotten> {
      const params = new URLSearchParams({ key });
      if (store) params.set("store", store);
      const response = await send(`${prefix}/cache?${params}`, {
        method: "DELETE",
        headers: { Accept: "application/json", "X-XSRF-TOKEN": token() },
      }).catch(() => null);
      const data = response?.ok ? ((await readJson(response)) ?? {}) : null;
      if (data) return (data as { forgotten?: unknown }).forgotten === true;
      return response?.status === 403 ? "Not allowed" : "Failed";
    },
  };
}

export type Api = ReturnType<typeof createApi>;
