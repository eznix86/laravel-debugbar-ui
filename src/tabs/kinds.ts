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

export const aiMediaKinds = {
  embeddings: "Embeddings",
  classification: "Classification",
  image: "Image",
  audio: "Audio",
  transcription: "Transcription",
} as const;

export type TimelineKind = keyof typeof timelineKinds;
