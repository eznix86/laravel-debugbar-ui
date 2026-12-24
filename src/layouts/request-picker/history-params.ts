export type HistoryFilter = {
  method: string;
  ip: string;
  here: boolean;
  query: string;
  pathname: string;
};

export const pageSize = 50;

export function historyParams(filter: HistoryFilter, offset: number): URLSearchParams {
  const { method, ip, here, query, pathname } = filter;
  const params = new URLSearchParams({ limit: String(pageSize), offset: String(offset) });
  if (method === "CLI") params.set("kind", "command");
  else if (method === "JOB") params.set("kind", "job");
  else if (method) params.set("method", method);
  const text = query.trim();
  if (here) params.set("uri", pathname);
  else if (text) params.set("uri", `*${text}*`);
  if (ip.trim()) params.set("ip", ip.trim());
  return params;
}
