import { describe, expect, test } from "vite-plus/test";

import { aMessage } from "~/testing/bar.tsx";
import { filterMessages, isLong } from "~/tabs/messages/filter-messages.ts";

const messages = [
  aMessage({ message: "Order saved", level: "INFO", target: "app::orders" }),
  aMessage({ message: "Slow query", level: "warn", target: "db", fields: [["table", "users"]] }),
  aMessage({ message: "Mail failed", level: "ERROR", target: "mail" }),
];

const found = (filter: { q: string; level: string }) =>
  filterMessages(messages, filter).map((row) => row.index);

describe("filtering messages", () => {
  test("an empty filter keeps every message", () => {
    expect(found({ q: "", level: "" })).toEqual([0, 1, 2]);
  });

  test("a level keeps only that level, whatever the case", () => {
    expect(found({ q: "", level: "WARN" })).toEqual([1]);
  });

  test("the search reads the message text", () => {
    expect(found({ q: "MAIL fail", level: "" })).toEqual([2]);
  });

  test("the search reads the target", () => {
    expect(found({ q: "app::", level: "" })).toEqual([0]);
  });

  test("the search reads the field names and values", () => {
    expect(found({ q: "users", level: "" })).toEqual([1]);
  });

  test("spaces around the search are ignored", () => {
    expect(found({ q: "  slow  ", level: "" })).toEqual([1]);
  });

  test("a search and a level must both match", () => {
    expect(found({ q: "order", level: "ERROR" })).toEqual([]);
  });
});

describe("a long message", () => {
  test.each([
    ["x".repeat(161), true],
    ["x".repeat(160), false],
    ["one\ntwo", true],
    ["short", false],
  ])("%j is long: %s", (text, long) => {
    expect(isLong(aMessage({ message: text }))).toBe(long);
  });
});
