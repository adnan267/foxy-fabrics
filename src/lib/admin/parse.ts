import { slugify } from "@/lib/money";
import { fromInputDate, type FieldSpec } from "./field-types";

export function parseFields(fields: FieldSpec[], fd: FormData, opts: { slugFrom?: string } = {}) {
  const data: Record<string, unknown> = {};
  const errors: Record<string, string> = {};
  for (const f of fields) {
    const raw = fd.get(f.name);
    const str = typeof raw === "string" ? raw.trim() : "";
    const empty = str === "";
    if (f.type === "boolean") { data[f.name] = raw === "on" || raw === "true"; continue; }
    if (f.type === "password") continue;
    if (empty) {
      if (f.required) errors[f.name] = `${f.label} is required`;
      data[f.name] = f.type === "tags" ? (f.name.endsWith("Csv") ? "" : []) : null;
      continue;
    }
    switch (f.type) {
      case "number": {
        const n = Number(str);
        if (!Number.isInteger(n) || (f.min !== undefined && n < f.min)) errors[f.name] = `${f.label} must be a whole number${f.min !== undefined ? ` ≥ ${f.min}` : ""}`;
        else data[f.name] = n;
        break;
      }
      case "decimal": {
        const n = Number(str);
        if (!Number.isFinite(n) || n < 0) errors[f.name] = `${f.label} must be a positive number`;
        else data[f.name] = n;
        break;
      }
      case "datetime": {
        const d = fromInputDate(str);
        if (!d) errors[f.name] = `${f.label} is not a valid date`; else data[f.name] = d;
        break;
      }
      case "tags": { const list = str.split(",").map((s) => s.trim()).filter(Boolean); data[f.name] = f.name.endsWith("Csv") ? list.join(",") : list; break; }
      case "select": {
        if (f.options && f.options.length && !f.options.some((o) => o.value === str)) errors[f.name] = `Invalid ${f.label}`;
        else data[f.name] = str;
        break;
      }
      case "image":
      case "url": {
        if (!/^(https:\/\/|\/)/.test(str)) errors[f.name] = `${f.label} must start with https:// or /`;
        else data[f.name] = str;
        break;
      }
      case "email": {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str)) errors[f.name] = "Enter a valid email"; else data[f.name] = str.toLowerCase();
        break;
      }
      case "color": {
        if (!/^#[0-9a-fA-F]{6}$/.test(str)) errors[f.name] = `${f.label} must be a hex color like #780D29`; else data[f.name] = str;
        break;
      }
      default: data[f.name] = str.slice(0, f.type === "textarea" ? 20000 : 500);
    }
  }
  if (opts.slugFrom && "slug" in data) {
    const src = typeof data[opts.slugFrom] === "string" ? (data[opts.slugFrom] as string) : "";
    data.slug = slugify(typeof data.slug === "string" && data.slug ? (data.slug as string) : src);
    if (!data.slug) errors.slug = "Could not create a slug. Enter one manually.";
  }
  return { data, errors };
}
