import type { DebugRecord, MissingRecord } from "~/types/record.ts";

export function missingText(stored: DebugRecord | MissingRecord | null | undefined): string {
  if (stored && "missing" in stored) {
    if (stored.missing === 403) return "History is not available from this address.";
    if (stored.missing === 0) return "This request could not be loaded.";
    return "This request is no longer stored.";
  }
  return "Loading…";
}
