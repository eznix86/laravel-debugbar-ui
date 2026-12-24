export const ms = (value: number): string =>
  value >= 1000 ? `${(value / 1000).toFixed(2)}s` : `${value.toFixed(value < 10 ? 2 : 0)}ms`;

export const statusClass = (status: number): string =>
  status >= 500 ? "is-error" : status >= 400 ? "is-warning" : "is-ok";

export function statusOf(item: { kind?: string; status: number }): string {
  return !item.kind || item.kind === "request"
    ? statusClass(item.status)
    : item.status === 0
      ? "is-ok"
      : "is-error";
}

export const megabytes = (bytes: number): string =>
  `${(bytes / 1048576).toFixed(bytes < 10485760 ? 1 : 0)} MB`;

export const size = (bytes: number): string =>
  bytes < 1048576 ? `${Math.ceil(bytes / 1024)} KB` : megabytes(bytes);

export const clock = (timeMs: number): string =>
  timeMs ? new Date(timeMs).toLocaleTimeString([], { hour12: false }) : "";

export const tokenCount = (value: number): string =>
  value >= 1e6
    ? `${(value / 1e6).toFixed(1)}M`
    : value >= 1000
      ? `${(value / 1000).toFixed(1)}K`
      : String(value);

export function audioLength(seconds: number): string {
  const whole = Math.round(seconds);
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  if (minutes === 0) return `${rest}s`;
  return `${minutes}m ${String(rest).padStart(2, "0")}s`;
}

export const dotted = (...names: (string | null | undefined)[]): string =>
  names.filter(Boolean).join(" · ");
