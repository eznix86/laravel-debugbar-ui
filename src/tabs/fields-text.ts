import type { Field } from "~/types/record.ts";

export const fieldsText = (fields: Field[]): string =>
  fields.map(([key, value]) => `${key}=${value}`).join(" · ");
