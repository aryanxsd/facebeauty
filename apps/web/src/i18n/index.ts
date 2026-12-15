import { en, type Copy } from "./en";

// v1 is English only. A locale switch can be added here later.
export function getCopy(): Copy {
  return en;
}

/** Fills {placeholders} in a copy string. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, key: string) =>
    key in values ? String(values[key]) : m,
  );
}
