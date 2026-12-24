import { describe, expect, test } from "vite-plus/test";

import { createFeatures } from "~/features.ts";

describe("features the packages send", () => {
  test.each([
    ["logs", true],
    ["config", true],
    ["explain", true],
    ["query_result", true],
    ["timeline_queries", false],
    ["annotations", false],
  ] as const)("%s is %s when the page sends no features", (name, expected) => {
    const features = createFeatures(undefined);

    const active = features.active(name);

    expect(active).toBe(expected);
  });

  test.each(["logs", "config", "explain", "query_result"] as const)(
    "%s stays on when the page sends other names only",
    (name) => {
      const features = createFeatures({ annotations: true });

      const active = features.active(name);

      expect(active).toBe(true);
    },
  );

  test.each(["timeline_queries", "annotations"] as const)(
    "%s stays off when the page sends other names only",
    (name) => {
      const features = createFeatures({ logs: false });

      const active = features.active(name);

      expect(active).toBe(false);
    },
  );

  test("a name sent as false turns a default-on feature off", () => {
    const features = createFeatures({ explain: false });

    const active = features.active("explain");

    expect(active).toBe(false);
  });

  test("a name sent as true turns a default-off feature on", () => {
    const features = createFeatures({ annotations: true });

    const active = features.active("annotations");

    expect(active).toBe(true);
  });

  test("a value that is not true or false falls back to the default", () => {
    const features = createFeatures({ logs: "no", annotations: 1 });

    expect([features.active("logs"), features.active("annotations")]).toEqual([true, false]);
  });

  test("value returns what the page sent", () => {
    const features = createFeatures({ query_result: false });

    const value = features.value("query_result");

    expect(value).toBe(false);
  });
});
