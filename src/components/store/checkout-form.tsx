"use client";
import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { placeOrderAction } from "@/actions/checkout";
import { checkoutSchema } from "@/lib/checkout-schema";
import { PAYMENT_METHOD_LABEL, PROVINCES } from "@/lib/constants";
import { formatPrice } from "@/lib/money";
import type { CartLine } from "@/lib/cart";
import type { z } from "zod";

type FormValues = z.input<typeof checkoutSchema>;
export type PayOption = { method: "COD" | "BANK_TRANSFER" | "JAZZCASH" | "EASYPAISA"; instructions?: string; details: { label: string; value: string }[] };
export type ZoneData = { provinces: string[]; fee: number; freeMin: number; isDefault: boolean };

export function CheckoutForm({ lines, subtotal, discount, couponCode, payOptions, zones, fallbackFee, fallbackFreeMin, defaults }: {
  lines: CartLine[]; subtotal: number; discount: number; couponCode: string | null; payOptions: PayOption[];
  zones: ZoneData[]; fallbackFee: number; fallbackFreeMin: number;
  defaults: { name: string; email: string; phone: string };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [serverErr, setServerErr] = useState<string | null>(null);
  const { register, handleSubmit, watch, setError, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { name: defaults.name, email: defaults.email, phone: defaults.phone, paymentMethod: payOptions[0]?.method, whatsappOptIn: false, province: undefined },
  });
  const province = watch("province");
  const method = watch("paymentMethod");
  const shipping = useMemo(() => {
    const zone = zones.find((z) => province && z.provinces.some((p) => p.toLowerCase() === province.toLowerCase())) ?? zones.find((z) => z.isDefault);
    const base = subtotal - discount;
    if (zone) return zone.freeMin > 0 && base >= zone.freeMin ? 0 : zone.fee;
    return fallbackFreeMin > 0 && base >= fallbackFreeMin ? 0 : fallbackFee;
  }, [province, zones, subtotal, discount, fallbackFee, fallbackFreeMin]);
  const total = subtotal - discount + shipping;
  const opt = payOptions.find((o) => o.method === method);

  const Err = ({ k }: { k: keyof FormValues }) => (errors[k] ? <p className="field-error">{String(errors[k]?.message)}</p> : null);

  return (
    <form
      noValidate
      className="grid gap-8 lg:grid-cols-[1fr_400px]"
      onSubmit={handleSubmit((v) => start(async () => {
        setServerErr(null);
        const r = await placeOrderAction(v);
        if (r.ok && r.redirectTo) { toast.success("Order placed!"); router.push(r.redirectTo); router.refresh(); return; }
        setServerErr(r.message ?? "Could not place your order");
        toast.error(r.message ?? "Could not place your order");
        for (const [k, m] of Object.entries(r.errors ?? {})) setError(k as keyof FormValues, { message: m });
      }))}
    >
      <div className="space-y-8">
        <section className="space-y-4 rounded-xl border border-line p-5">
          <h2 className="text-2xl font-bold">Contact & delivery</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="label" htmlFor="c-name">Full name</label><input id="c-name" autoComplete="name" className="input" {...register("name")} /><Err k="name" /></div>
            <div><label className="label" htmlFor="c-email">Email</label><input id="c-email" type="email" autoComplete="email" className="input" {...register("email")} /><Err k="email" /></div>
            <div><label className="label" htmlFor="c-phone">Phone / WhatsApp</label><input id="c-phone" type="tel" autoComplete="tel" placeholder="03XX XXXXXXX" className="input" {...register("phone")} /><Err k="phone" /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="c-a1">Street address</label><input id="c-a1" autoComplete="address-line1" className="input" {...register("addressLine1")} /><Err k="addressLine1" /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="c-a2">Apartment, landmark (optional)</label><input id="c-a2" autoComplete="address-line2" className="input" {...register("addressLine2")} /></div>
            <div><label className="label" htmlFor="c-city">City</label><input id="c-city" autoComplete="address-level2" className="input" {...register("city")} /><Err k="city" /></div>
            <div><label className="label" htmlFor="c-prov">Province</label>
              <select id="c-prov" className="input" defaultValue="" {...register("province")}><option value="" disabled>Select province</option>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</select><Err k="province" />
            </div>
            <div><label className="label" htmlFor="c-zip">Postal code (optional)</label><input id="c-zip" autoComplete="postal-code" className="input" {...register("postalCode")} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="c-notes">Order notes (optional)</label><textarea id="c-notes" className="input" {...register("notes")} /></div>
          </div>
        </section>

        <section className="space-y-3 rounded-xl border border-line p-5">
          <h2 className="text-2xl font-bold">Payment method</h2>
          {payOptions.length === 0 && <p className="text-sm text-red-700">No payment method is currently available. Please contact us.</p>}
          {payOptions.map((o) => (
            <label key={o.method} className={`flex cursor-pointer items-start gap-3 rounded-lg border-2 p-3 ${method === o.method ? "border-burgundy bg-burgundy/5" : "border-line"}`}>
              <input type="radio" value={o.method} className="mt-1 accent-[#780d29]" {...register("paymentMethod")} />
              <span><span className="font-semibold">{PAYMENT_METHOD_LABEL[o.method]}</span></span>
            </label>
          ))}
          {opt && (opt.instructions || opt.details.length > 0) && (
            <div className="rounded-lg bg-cream p-4 text-sm">
              {opt.instructions && <p>{opt.instructions}</p>}
              {opt.details.length > 0 && <dl className="mt-2 space-y-1">{opt.details.map((d) => <div key={d.label} className="flex gap-2"><dt className="font-semibold">{d.label}:</dt><dd className="break-all">{d.value}</dd></div>)}</dl>}
              {opt.method !== "COD" && (
                <div className="mt-3"><label className="label" htmlFor="c-ref">Transaction / reference ID (after you pay)</label><input id="c-ref" className="input" {...register("paymentReference")} />
                  <p className="mt-1 text-xs text-muted">Your order is confirmed once we verify the payment. You can also add the reference later via WhatsApp.</p></div>
              )}
            </div>
          )}
          <Err k="paymentMethod" />
          <label className="flex items-center gap-2 pt-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#780d29]" {...register("whatsappOptIn")} /> Send my order confirmation on WhatsApp too</label>
        </section>
      </div>

      <aside className="h-fit space-y-4 rounded-xl border border-line bg-cream p-5 lg:sticky lg:top-28">
        <h2 className="text-2xl font-bold">Your order</h2>
        <ul className="space-y-3">
          {lines.map((l) => (
            <li key={l.id} className="flex gap-3 text-sm">
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-white">{l.imageUrl && <Image src={l.imageUrl} alt="" fill sizes="56px" className="object-cover" />}<span className="absolute right-0 top-0 rounded-bl bg-burgundy px-1.5 text-[10px] font-bold text-white">{l.quantity}</span></span>
              <span className="flex-1"><span className="block font-medium leading-snug">{l.name}</span>{l.variantLabel && <span className="text-xs text-muted">{l.variantLabel}</span>}</span>
              <span className="font-semibold">{formatPrice(l.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-line pt-3 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
          {discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount {couponCode && `(${couponCode})`}</dt><dd>-{formatPrice(discount)}</dd></div>}
          <div className="flex justify-between"><dt>Shipping</dt><dd>{shipping === 0 ? "Free" : formatPrice(shipping)}</dd></div>
          <div className="flex justify-between border-t border-line pt-3 text-xl font-bold"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
        </dl>
        {serverErr && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{serverErr}</p>}
        <button className="btn-primary w-full" disabled={pending || payOptions.length === 0}>{pending ? "Placing order…" : `Place order · ${formatPrice(total)}`}</button>
      </aside>
    </form>
  );
}
