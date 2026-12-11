export type Option = { value: string; label: string };
export type FieldType = "text" | "textarea" | "number" | "decimal" | "boolean" | "select" | "image" | "datetime" | "tags" | "color" | "url" | "email" | "password";
export type FieldSpec = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: Option[];
  help?: string;
  placeholder?: string;
  list?: boolean; // show as a column in resource list
  rows?: number;
  full?: boolean; // span both columns
  min?: number;
};

const PKT_OFFSET_MS = 5 * 3600 * 1000;
/** Date -> value for <input type="datetime-local"> in Pakistan time. */
export function toInputDate(d: Date | string | null | undefined): string {
  if (!d) return "";
  const t = new Date(d).getTime();
  if (Number.isNaN(t)) return "";
  return new Date(t + PKT_OFFSET_MS).toISOString().slice(0, 16);
}
/** datetime-local string (Pakistan time) -> Date */
export function fromInputDate(v: string): Date | null {
  if (!v) return null;
  const d = new Date(`${v}:00+05:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}
