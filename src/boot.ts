import type { SentFeatures } from "~/features.ts";

export type Boot = {
  id?: number;
  editor?: string;
  root?: string;
  prefix?: string;
  stacked?: number[];
  features?: SentFeatures;
  language?: unknown;
};

export function readBoot(): Boot {
  return (window as { __debugbar?: Boot }).__debugbar ?? {};
}
