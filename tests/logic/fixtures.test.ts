import { describe, expect, test } from "vite-plus/test";

const files = import.meta.glob<string>("/fixtures/**/*.json", {
  eager: true,
  query: "?raw",
  import: "default",
});

const privatePatterns: [string, RegExp][] = [
  ["a user home path", /\/Users\//],
  ["a bcrypt hash", /\$2[aby]\$\d\d\$/],
  ["an argon hash", /\$argon2/],
  ["an email that is not example.com", /[\w.+-]+@(?!example\.com\b)[\w-]+(\.[\w-]+)+/],
];

describe("fixtures", () => {
  test("the fixtures are found", () => {
    const count = Object.keys(files).length;

    expect(count).toBe(20);
  });

  test.each(Object.entries(files))("%s has valid JSON", (_path, text) => {
    const parse = () => JSON.parse(text);

    expect(parse).not.toThrow();
  });

  describe.each(privatePatterns)("no fixture holds %s", (_name, pattern) => {
    test.each(Object.entries(files))("%s", (_path, text) => {
      const found = pattern.exec(text)?.[0];

      expect(found).toBeUndefined();
    });
  });
});
