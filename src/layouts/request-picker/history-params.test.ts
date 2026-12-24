import { describe, expect, test } from "vite-plus/test";

import { historyParams, type HistoryFilter } from "~/layouts/request-picker/history-params.ts";

const filter = (overrides: Partial<HistoryFilter> = {}): HistoryFilter => ({
  method: "",
  ip: "",
  here: false,
  query: "",
  pathname: "/orders",
  ...overrides,
});

const text = (overrides: Partial<HistoryFilter> = {}, offset = 0) =>
  historyParams(filter(overrides), offset).toString();

describe("history parameters", () => {
  test("ask for one page from an offset", () => {
    expect(text({}, 100)).toBe("limit=50&offset=100");
  });

  test("a method filters by method", () => {
    expect(text({ method: "POST" })).toBe("limit=50&offset=0&method=POST");
  });

  test("CLI asks for commands", () => {
    expect(text({ method: "CLI" })).toBe("limit=50&offset=0&kind=command");
  });

  test("JOB asks for jobs", () => {
    expect(text({ method: "JOB" })).toBe("limit=50&offset=0&kind=job");
  });

  test("a search wraps the text in stars", () => {
    expect(text({ query: " shoes " })).toBe("limit=50&offset=0&uri=*shoes*");
  });

  test("this page wins over a search", () => {
    expect(text({ here: true, query: "shoes" })).toBe("limit=50&offset=0&uri=%2Forders");
  });

  test("an IP is trimmed", () => {
    expect(text({ ip: " 10.0.0.1 " })).toBe("limit=50&offset=0&ip=10.0.0.1");
  });

  test("a blank search and a blank IP add nothing", () => {
    expect(text({ query: "  ", ip: " " })).toBe("limit=50&offset=0");
  });
});
