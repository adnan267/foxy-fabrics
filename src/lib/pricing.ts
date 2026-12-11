import { parseList } from "@/lib/list";
import "server-only";
import { db } from "@/lib/db";
import { toNum } from "@/lib/money";
import { getSettings } from "@/lib/settings";

export type CouponResult = { ok: true; code: string; discount: number; description: string | null } | { ok: false; error: string };

export async function evaluateCoupon(rawCode: string | null | undefined, subtotal: number): Promise<CouponResult> {
  const code = (rawCode ?? "").trim().toUpperCase();
  if (!code) return { ok: false, error: "Enter a coupon code" };
  const c = await db.coupon.findUnique({ where: { code } });
  const now = new Date();
  if (!c || !c.isActive) return { ok: false, error: "Invalid coupon code" };
  if (c.startsAt && c.startsAt > now) return { ok: false, error: "This coupon is not active yet" };
  if (c.expiresAt && c.expiresAt < now) return { ok: false, error: "This coupon has expired" };
  if (c.usageLimit !== null && c.usedCount >= c.usageLimit) return { ok: false, error: "This coupon has reached its usage limit" };
  const min = toNum(c.minOrderAmount);
  if (min > 0 && subtotal < min) return { ok: false, error: `Minimum order of Rs. ${Math.round(min).toLocaleString("en-PK")} required` };
  let discount = c.discountType === "PERCENT" ? (subtotal * toNum(c.discountValue)) / 100 : toNum(c.discountValue);
  const cap = toNum(c.maxDiscount);
  if (c.discountType === "PERCENT" && cap > 0) discount = Math.min(discount, cap);
  discount = Math.min(Math.round(discount), subtotal);
  return { ok: true, code: c.code, discount, description: c.description };
}

export async function computeShipping(province: string | null | undefined, subtotal: number): Promise<{ fee: number; eta: string | null; zone: string | null }> {
  const [zones, settings] = await Promise.all([
    db.shippingZone.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    getSettings(),
  ]);
  const norm = (s: string) => s.trim().toLowerCase();
  const match = province ? zones.find((z) => parseList(z.provincesCsv).some((p) => norm(p) === norm(province))) : undefined;
  const zone = match ?? zones.find((z) => z.isDefault);
  if (zone) {
    const freeMin = toNum(zone.freeShippingMin);
    const free = freeMin > 0 && subtotal >= freeMin;
    return { fee: free ? 0 : toNum(zone.fee), eta: zone.estimatedDays, zone: zone.name };
  }
  const freeMin = settings.shipping.freeShippingMin;
  const free = freeMin > 0 && subtotal >= freeMin;
  return { fee: free ? 0 : settings.shipping.defaultFee, eta: settings.shipping.estimatedDays, zone: null };
}
