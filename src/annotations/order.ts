import type { Annotation } from "~/types/annotation.ts";

export const isPending = (item: Annotation): boolean => item.status === "pending";

export const pendingCount = (items: Annotation[]): number => items.filter(isPending).length;

export const orderedAnnotations = (items: Annotation[]): Annotation[] => [
  ...items.filter(isPending),
  ...items.filter((item) => !isPending(item)),
];

export const annotationNumber = (items: Annotation[], item: Annotation): number =>
  orderedAnnotations(items).indexOf(item) + 1;
