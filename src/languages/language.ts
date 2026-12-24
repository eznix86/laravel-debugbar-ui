export type Language = {
  tokens: { pattern: RegExp; kinds: string[] };
  isAppFile: (path: string) => boolean;
};
