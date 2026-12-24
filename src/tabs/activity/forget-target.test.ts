import { describe, expect, test } from "vite-plus/test";

import { anEntry } from "~/testing/bar.tsx";
import { forgetId, forgetTarget } from "~/tabs/activity/forget-target.ts";

describe("a cache entry that can be forgotten", () => {
  test.each(["cache hit", "cache written", "Cache HIT"])("%s has a target", (message) => {
    const entry = anEntry("cache", message, {
      fields: [
        ["key", "user:1"],
        ["store", "redis"],
      ],
    });

    expect(forgetTarget(entry)).toEqual({ store: "redis", key: "user:1" });
  });

  test("a missing store reads as an empty store", () => {
    const entry = anEntry("cache", "cache hit", { fields: [["key", "user:1"]] });

    expect(forgetTarget(entry)).toEqual({ store: "", key: "user:1" });
  });

  test("a miss has no target", () => {
    const entry = anEntry("cache", "cache miss", { fields: [["key", "user:1"]] });

    expect(forgetTarget(entry)).toBeNull();
  });

  test("an entry without a key has no target", () => {
    expect(forgetTarget(anEntry("cache", "cache hit"))).toBeNull();
  });

  test("a redis entry has no target", () => {
    const entry = anEntry("redis", "cache hit", { fields: [["key", "k"]] });

    expect(forgetTarget(entry)).toBeNull();
  });
});

test("the id keeps the store and the key apart", () => {
  expect(forgetId({ store: "a", key: "bc" })).not.toBe(forgetId({ store: "ab", key: "c" }));
});
