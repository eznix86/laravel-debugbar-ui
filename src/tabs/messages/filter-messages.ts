import type { Message } from "~/types/record.ts";

export const levels = ["ERROR", "WARN", "INFO", "DEBUG", "TRACE"] as const;

export type Filter = { q: string; level: string };

export type Row = { message: Message; index: number };

export function filterMessages(messages: Message[], { q, level }: Filter): Row[] {
  const needle = q.trim().toLowerCase();
  return messages
    .map((message, index) => ({ message, index }))
    .filter(
      ({ message }) =>
        (!level || message.level.toUpperCase() === level) &&
        (!needle ||
          [message.message, message.target, ...message.fields.flat()]
            .join(" ")
            .toLowerCase()
            .includes(needle)),
    );
}

export function isLong(message: Message): boolean {
  return message.message.length > 160 || message.message.includes("\n");
}
