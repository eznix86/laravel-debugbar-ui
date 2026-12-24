const defaults = {
  logs: true,
  config: true,
  explain: true,
  query_result: true,
  timeline_queries: false,
  annotations: false,
};

export type FeatureName = keyof typeof defaults;

export type SentFeatures = Partial<Record<string, unknown>> | null | undefined;

export function createFeatures(sent: SentFeatures) {
  const value = <K extends FeatureName>(name: K): (typeof defaults)[K] => {
    const given = sent?.[name];
    return (typeof given === "boolean" ? given : defaults[name]) as (typeof defaults)[K];
  };

  return { active: (name: FeatureName): boolean => value(name), value };
}

export type Features = ReturnType<typeof createFeatures>;
