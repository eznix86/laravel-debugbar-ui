import { createApi } from "~/api.ts";

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export const summary = (id: number, extra = {}) => ({
  id,
  method: "GET",
  uri: `/page-${id}`,
  status: 200,
  duration_ms: 5,
  ...extra,
});

export function fakeApi(answer: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const calls: { url: string; method: string }[] = [];
  const send = async (url: string, init?: RequestInit) => {
    calls.push({ url, method: init?.method ?? "GET" });
    return answer(url, init);
  };
  return { api: createApi(send, "/_debugbar", () => "token"), calls };
}
