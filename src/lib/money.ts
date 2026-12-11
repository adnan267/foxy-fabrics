import type { Prisma } from "@/generated/prisma/client";

type Dec = Prisma.Decimal | number | string | null | undefined;

export function toNum(v: Dec): number {
  if (v === null || v === undefined) return 0;
  return typeof v === "number" ? v : Number(v.toString());
}

export function formatPrice(v: Dec): string {
  return `Rs. ${Math.round(toNum(v)).toLocaleString("en-PK")}`;
}

/** Effective selling price: sale price if it is a real discount, else regular. */
export function effectivePrice(regular: Dec, sale: Dec): number {
  const r = toNum(regular);
  const s = sale === null || sale === undefined ? 0 : toNum(sale);
  return s > 0 && s < r ? s : r;
}

export function discountPercent(regular: Dec, sale: Dec): number {
  const r = toNum(regular);
  const e = effectivePrice(regular, sale);
  return r > 0 && e < r ? Math.round(((r - e) / r) * 100) : 0;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
