import { readdirSync } from "node:fs";
import { expect, test } from "vite-plus/test";

test("the build holds exactly one file", () => {
  const files = readdirSync("dist");

  expect(files).toEqual(["debugbar.js"]);
});
