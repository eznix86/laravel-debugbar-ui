import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll } from "~tests/browser/open.ts";
import { rowNames, showTimeline } from "~tests/browser/timeline-view.ts";

afterEach(closeAll);

describe("a record without phases", () => {
  test("draws the request, the measure and the queries with no Handler or Middleware", async () => {
    const opened = await showTimeline(false, "old-record");

    const names = rowNames(opened);

    expect(names).toEqual([
      "Request",
      "Query",
      "Query",
      "Cache",
      "Query",
      "Cache",
      "Query",
      "Cache",
      "Query",
      "GET /up",
      "HTTP",
      "Mail",
      "View",
      "Query",
    ]);
  });
});
