type Timed = { start_ms: number; duration_ms?: number | null };

export function covered(spans: Timed[]): number {
  const ranges = spans
    .filter((span) => span.duration_ms != null)
    .map((span): [number, number] => [span.start_ms, span.start_ms + (span.duration_ms ?? 0)]);
  let total = 0;
  let end = 0;
  for (const [start, stop] of ranges.sort((a, b) => a[0] - b[0])) {
    total += Math.max(stop - Math.max(start, end), 0);
    end = Math.max(end, stop);
  }
  return total;
}
