import { describe, expect, test } from "vite-plus/test";

import { isMasked, kindLabel, queryTime, uriLabel } from "~/tabs/request/request-facts.ts";
import { aQuery, aRecord } from "~/testing/bar.tsx";

describe("request facts", () => {
  test.each([
    [undefined, "HTTP request"],
    ["request", "HTTP request"],
    ["command", "Console command"],
    ["job", "Queued job"],
    ["scheduled", "scheduled"],
  ])("the kind %s reads %s", (kind, text) => {
    const label = kindLabel(kind);

    expect(label).toBe(text);
  });

  test.each([
    [undefined, "URI"],
    ["request", "URI"],
    ["command", "Command"],
    ["job", "Job"],
  ])("the kind %s names its address %s", (kind, text) => {
    const label = uriLabel(aRecord([], { kind }));

    expect(label).toBe(text);
  });

  test("query time adds the duration of each query", () => {
    const record = aRecord([], {
      queries: [aQuery({ duration_ms: 1.5 }), aQuery({ duration_ms: 2 })],
    });

    const total = queryTime(record);

    expect(total).toBe(3.5);
  });

  test("only the six dots mask a header value", () => {
    const flags = [isMasked("••••••"), isMasked("secret"), isMasked("")];

    expect(flags).toEqual([true, false, false]);
  });
});
