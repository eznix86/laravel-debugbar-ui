export type LineLevel = "is-error" | "is-warning" | "";

export function lineLevel(line: string): LineLevel {
  if (/\b(ERROR|CRITICAL|ALERT|EMERGENCY)\b/.test(line)) return "is-error";
  if (/\bWARN(ING)?\b/.test(line)) return "is-warning";
  return "";
}
