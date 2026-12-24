import { describe, expect, test } from "vite-plus/test";

import {
  audioLength,
  dotted,
  megabytes,
  ms,
  size,
  statusClass,
  statusOf,
  tokenCount,
} from "~/format.ts";

describe("format", () => {
  test.each([
    [0.5, "0.50ms"],
    [12.4, "12ms"],
    [1500, "1.50s"],
  ])("%d milliseconds read %s", (value, text) => {
    const result = ms(value);

    expect(result).toBe(text);
  });

  test.each([
    [1048576, "1.0 MB"],
    [10485760, "10 MB"],
    [52428800, "50 MB"],
  ])("%d bytes read %s in megabytes", (bytes, text) => {
    const result = megabytes(bytes);

    expect(result).toBe(text);
  });

  test.each([
    [1, "1 KB"],
    [1500, "2 KB"],
    [2 * 1048576, "2.0 MB"],
  ])("%d bytes read %s as a size", (bytes, text) => {
    const result = size(bytes);

    expect(result).toBe(text);
  });

  test.each([
    [200, "is-ok"],
    [404, "is-warning"],
    [500, "is-error"],
  ])("status %d is %s", (status, name) => {
    const result = statusClass(status);

    expect(result).toBe(name);
  });

  test.each([
    [{ status: 200 }, "is-ok"],
    [{ kind: "command", status: 0 }, "is-ok"],
    [{ kind: "command", status: 1 }, "is-error"],
  ])("%j has the status class %s", (item, name) => {
    const result = statusOf(item);

    expect(result).toBe(name);
  });

  test.each([
    [0, "0"],
    [999, "999"],
    [1000, "1.0K"],
    [1234, "1.2K"],
    [1500000, "1.5M"],
  ])("%d tokens read %s", (value, text) => {
    expect(tokenCount(value)).toBe(text);
  });

  test("joins names with a dot and leaves out the empty ones", () => {
    expect(dotted("local", "", undefined, "demo")).toBe("local · demo");
  });

  test.each([
    [0, "0s"],
    [45, "45s"],
    [65, "1m 05s"],
    [3600, "60m 00s"],
    [59.6, "1m 00s"],
  ])("%d audio seconds read %s", (seconds, text) => {
    expect(audioLength(seconds)).toBe(text);
  });
});
