import { parseList } from "@/lib/list";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { loadCart } from "@/lib/cart";
import { evaluateCoupon } from "@/lib/pricing";
import { toNum } from "@/lib/money";
import { buildMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { CheckoutForm, type PayOption } from "@/components/store/checkout-form";

export const dynamic = "force-dynamic";
export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "Checkout", path: "/checkout", noindex: true });

export default async function CheckoutPage() {
  const [cart, settings, user, zones] = await Promise.all([
    loadCart(), getSettings(), getCurrentUser(), db.shippingZone.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  if (!cart.lines.length) redirect("/cart");
  if (cart.lines.some((l) => l.problem)) redirect("/cart");
  let discount = 0;
  let couponCode: string | null = null;
  if (cart.couponCode) {
    const c = await evaluateCoupon(cart.couponCode, cart.subtotal);
    if (c.ok) { discount = c.discount; couponCode = c.code; }
  }
  const p = settings.payment;
  const rows = (pairs: [string, string | undefined][]) => pairs.filter((x): x is [string, string] => !!x[1]).map(([label, value]) => ({ label, value }));
  const payOptions: PayOption[] = [];
  if (p.cod.enabled) payOptions.push({ method: "COD", instructions: p.cod.instructions, details: [] });
  if (p.bankTransfer.enabled) payOptions.push({ method: "BANK_TRANSFER", instructions: p.bankTransfer.instructions, details: rows([["Bank", p.bankTransfer.bankName], ["Account title", p.bankTransfer.accountTitle], ["Account number", p.bankTransfer.accountNumber], ["IBAN", p.bankTransfer.iban]]) });
  if (p.jazzcash.enabled) payOptions.push({ method: "JAZZCASH", instructions: p.jazzcash.instructions, details: rows([["Account title", p.jazzcash.accountTitle], ["JazzCash number", p.jazzcash.accountNumber]]) });
  if (p.easypaisa.enabled) payOptions.push({ method: "EASYPAISA", instructions: p.easypaisa.instructions, details: rows([["Account title", p.easypaisa.accountTitle], ["Easypaisa number", p.easypaisa.accountNumber]]) });

  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-4xl font-bold">Checkout</h1>
      <CheckoutForm
        lines={cart.lines} subtotal={cart.subtotal} discount={discount} couponCode={couponCode} payOptions={payOptions}
        zones={zones.map((z) => ({ provinces: parseList(z.provincesCsv), fee: toNum(z.fee), freeMin: toNum(z.freeShippingMin), isDefault: z.isDefault }))}
        fallbackFee={settings.shipping.defaultFee} fallbackFreeMin={settings.shipping.freeShippingMin}
        defaults={{ name: user?.name ?? "", email: user?.email ?? "", phone: user?.phone ?? "" }}
      />
    </div>
  );
}
