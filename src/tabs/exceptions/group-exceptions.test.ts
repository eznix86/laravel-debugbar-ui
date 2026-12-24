import { describe, expect, test } from "vite-plus/test";

import { groupExceptions } from "~/tabs/exceptions/group-exceptions.ts";
import { anEntry } from "~/testing/bar.tsx";

const failure = (message: string, location: string, extra: [string, string][] = []) =>
  anEntry("exceptions", message, { fields: [["location", location], ...extra] });

describe("groupExceptions", () => {
  test("the same message at the same place is one group with a count", () => {
    const groups = groupExceptions([failure("boom", "a.rs:1"), failure("boom", "a.rs:1")]);

    expect(groups.map((group) => group.count)).toEqual([2]);
  });

  test("the same message at another place is another group", () => {
    const groups = groupExceptions([failure("boom", "a.rs:1"), failure("boom", "b.rs:2")]);

    expect(groups.map((group) => group.count)).toEqual([1, 1]);
  });

  test("the type is Error when the entry has none", () => {
    const [group] = groupExceptions([failure("boom", "a.rs:1")]);

    expect(group.type).toBe("Error");
  });

  test("the type comes from the entry", () => {
    const [group] = groupExceptions([failure("boom", "a.rs:1", [["type", "IoError"]])]);

    expect(group.type).toBe("IoError");
  });

  test("causes are read from the JSON field", () => {
    const [group] = groupExceptions([failure("boom", "a.rs:1", [["causes", '["x","y"]']])]);

    expect(group.causes).toEqual(["x", "y"]);
  });

  test.each([["not json"], ['"text"'], ["{}"]])("causes %s give an empty list", (text) => {
    const [group] = groupExceptions([failure("boom", "a.rs:1", [["causes", text]])]);

    expect(group.causes).toEqual([]);
  });
});
