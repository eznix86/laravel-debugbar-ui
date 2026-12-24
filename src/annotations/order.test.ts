import { describe, expect, test } from "vite-plus/test";

import { annotationNumber, orderedAnnotations, pendingCount } from "~/annotations/order.ts";
import type { Annotation } from "~/types/annotation.ts";

const note = (id: number, status: string): Annotation => ({
  id,
  status,
  note: `note ${id}`,
  path: "/",
  selector: "h1",
});

const items = [note(1, "resolved"), note(2, "pending"), note(3, "resolved"), note(4, "pending")];

describe("the order of annotations", () => {
  test("puts the pending ones first and keeps the order inside each group", () => {
    const ids = orderedAnnotations(items).map((item) => item.id);

    expect(ids).toEqual([2, 4, 1, 3]);
  });

  test("counts the pending ones", () => {
    expect(pendingCount(items)).toBe(2);
  });

  test("numbers an annotation by its place in the shown order, from 1", () => {
    const numbers = items.map((item) => annotationNumber(items, item));

    expect(numbers).toEqual([3, 1, 4, 2]);
  });
});
