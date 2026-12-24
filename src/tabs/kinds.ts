export const timelineKinds = {
  middleware: "Middleware",
  handler: "Handler",
  measure: "Measure",
  query: "Query",
  cache: "Cache",
  http: "HTTP",
  view: "View",
  mail: "Mail",
  notification: "Notification",
  broadcast: "Broadcast",
  agent: "Agent",
  model: "Model",
  tool: "Tool",
} as const;

export type TimelineKind = keyof typeof timelineKinds;
