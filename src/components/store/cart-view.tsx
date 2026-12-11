"use client";
import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { applyCouponAction, removeCartItemAction, removeCouponAction, updateCartItemAction } from "@/actions/cart";
import { formatPrice } from "@/lib/money";
import type { CartLine } from "@/lib/cart";

export function CartView({ lines, subtotal, couponCode, discount }: { lines: CartLine[]; subtotal: number; couponCode: string | null; discount: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [code, setCode] = useState("");
  const run = (fn: () => Promise<{ ok: boolean; message?: string }>) =>
    start(async () => { const r = await fn(); if (!r.ok) toast.error(r.message ?? "Something went wrong"); else if (r.message) toast.success(r.message); router.refresh(); });
  const blocked = lines.some((l) => l.problem);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <ul className="divide-y divide-line rounded-xl border border-line" aria-busy={pending}>
        {lines.map((l) => (
          <li key={l.id} className="flex gap-4 p-4">
            <Link href={`/product/${l.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-cream">{l.imageUrl && <Image src={l.imageUrl} alt={l.name} fill sizes="96px" className="object-cover" />}</Link>
            <div className="flex flex-1 flex-col gap-1">
              <div className="flex justify-between gap-3">
                <div>
                  <Link href={`/product/${l.slug}`} className="font-semibold hover:text-burgundy">{l.name}</Link>
                  {l.variantLabel && <p className="text-sm text-muted">{l.variantLabel}</p>}
                  {l.problem && <p className="text-sm font-medium text-red-700">{l.problem}</p>}
                </div>
                <button aria-label={`Remove ${l.name}`} disabled={pending} onClick={() => run(() => removeCartItemAction(l.id))} className="flex h-9 w-9 items-center justify-center text-muted hover:text-red-700"><Trash2 size={18} /></button>
              </div>
              <div className="mt-auto flex items-center justify-between">
                <div className="flex items-center rounded-lg border border-line">
                  <button aria-label="Decrease quantity" disabled={pending} onClick={() => run(() => updateCartItemAction(l.id, l.quantity - 1))} className="flex h-10 w-10 items-center justify-center"><Minus size={14} /></button>
                  <span className="w-8 text-center text-sm font-semibold">{l.quantity}</span>
                  <button aria-label="Increase quantity" disabled={pending || l.quantity >= l.maxQty} onClick={() => run(() => updateCartItemAction(l.id, l.quantity + 1))} className="flex h-10 w-10 items-center justify-center disabled:opacity-40"><Plus size={14} /></button>
                </div>
                <div className="text-right"><p className="font-bold text-burgundy">{formatPrice(l.lineTotal)}</p>{l.quantity > 1 && <p className="text-xs text-muted">{formatPrice(l.unitPrice)} each</p>}</div>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <aside className="h-fit space-y-4 rounded-xl border border-line bg-cream p-5">
        <h2 className="text-2xl font-bold">Order Summary</h2>
        {couponCode ? (
          <div className="flex items-center justify-between rounded-lg bg-white p-3 text-sm">
            <span className="flex items-center gap-2"><Tag size={16} className="text-burgundy" /><b>{couponCode}</b> applied</span>
            <button disabled={pending} onClick={() => run(removeCouponAction)} className="text-burgundy underline">Remove</button>
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); if (code.trim()) run(() => applyCouponAction(code)); }} className="flex gap-2">
            <label htmlFor="coupon" className="sr-only">Coupon code</label>
            <input id="coupon" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Coupon code" className="input" />
            <button disabled={pending} className="btn-outline shrink-0">Apply</button>
          </form>
        )}
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
          {discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount</dt><dd>-{formatPrice(discount)}</dd></div>}
          <div className="flex justify-between"><dt>Shipping</dt><dd className="text-muted">Calculated at checkout</dd></div>
          <div className="flex justify-between border-t border-line pt-3 text-lg font-bold"><dt>Total</dt><dd>{formatPrice(subtotal - discount)}</dd></div>
        </dl>
        {blocked ? <p className="text-sm text-red-700">Fix the highlighted items to continue.</p> : <Link href="/checkout" className="btn-primary w-full">Proceed to Checkout</Link>}
        <Link href="/shop" className="block text-center text-sm text-burgundy underline">Continue shopping</Link>
      </aside>
    </div>
  );
}
