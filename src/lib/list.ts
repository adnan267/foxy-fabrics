/** D1 (SQLite) has no array columns, so small lists are stored as comma-separated text. */
export const parseList = (csv: string | null | undefined): string[] =>
  (csv ?? "").split(",").map((s) => s.trim()).filter(Boolean);
export const toCsv = (items: string[]): string => items.map((s) => s.trim()).filter(Boolean).join(",");
