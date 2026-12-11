"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingCart, Zap } from "lucide-react";
import { toast } from "sonner";
import { addToCartAction } from "@/actions/cart";
import { formatPrice } from "@/lib/money";
import { WishlistButton } from "./wishlist-button";

export type VariantData = { id: string; name: string; size: string | null; color: string | null; colorHex: string | null; price: number; regularPrice: number; stock: number };

export function PurchasePanel({ productId, basePrice, baseRegular, baseStock, variants, wished }: {
  productId: string; basePrice: number; baseRegular: number; baseStock: number; variants: VariantData[]; wished: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [qty, setQty] = useState(1);
  const [variantId, setVariantId] = useState<string | null>(variants.length === 1 ? variants[0].id : null);
  const v = variants.find((x) => x.id === variantId) ?? null;
  const price = v ? v.price : basePrice;
  const regular = v ? v.regularPrice : baseRegular;
  const stock = variants.length ? (v ? v.stock : null) : baseStock;
  const sizes = useMemo(() => [...new Set(variants.map((x) => x.size).filter(Boolean))] as string[], [variants]);
  const needsChoice = variants.length > 0 && !v;
  const canBuy = !needsChoice && (stock ?? 0) > 0 && price > 0;

  function add(buyNow: boolean) {
    start(async () => {
      const r = await addToCartAction({ productId, variantId, quantity: qty });
      if (!r.ok) return void toast.error(r.message ?? "Could not add to cart");
      toast.success("Added to cart");
      if (buyNow) router.push("/checkout"); else router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <span className="text-3xl font-bold text-burgundy">{price > 0 ? formatPrice(price) : "Price on request"}</span>
        {price > 0 && regular > price && <><span className="text-lg text-muted line-through">{formatPrice(regular)}</span><span className="rounded bg-burgundy px-2 py-0.5 text-xs font-bold text-white">-{Math.round(((regular - price) / regular) * 100)}%</span></>}
      </div>
      {variants.length > 0 && (
        <fieldset>
          <legend className="label">{sizes.length ? "Size / Color" : "Color"}{v ? `: ${v.name}` : ""}</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((x) => (
              <button type="button" key={x.id} onClick={() => setVariantId(x.id)} disabled={x.stock <= 0} aria-pressed={x.id === variantId}
                className={`flex min-h-11 items-center gap-2 rounded-lg border-2 px-3 text-sm ${x.id === variantId ? "border-burgundy bg-burgundy/5" : "border-line"} ${x.stock <= 0 ? "opacity-40 line-through" : "hover:border-burgundy"}`}>
                {x.colorHex && <span className="h-5 w-5 rounded-full border border-black/15" style={{ background: x.colorHex }} />}
                {x.name}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <p className={`text-sm font-medium ${canBuy ? "text-emerald-700" : "text-red-700"}`} aria-live="polite">
        {needsChoice ? "Select an option to see availability" : (stock ?? 0) > 0 ? ((stock ?? 0) <= 5 ? `Only ${stock} left in stock` : "In stock") : "Out of stock"}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-lg border border-line">
          <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} className="flex h-11 w-11 items-center justify-center"><Minus size={16} /></button>
          <span className="w-10 text-center font-semibold" aria-live="polite">{qty}</span>
          <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(stock ?? 10, q + 1))} className="flex h-11 w-11 items-center justify-center"><Plus size={16} /></button>
        </div>
        <button type="button" disabled={pending || (!needsChoice && !canBuy)} onClick={() => (needsChoice ? toast.error("Please choose an option first") : add(false))} className="btn-primary flex-1 sm:flex-none sm:px-8"><ShoppingCart size={18} /> Add to Cart</button>
        <button type="button" disabled={pending || !canBuy} onClick={() => add(true)} className="btn-outline flex-1 sm:flex-none"><Zap size={18} /> Buy Now</button>
        <WishlistButton productId={productId} initial={wished} className="border border-line" />
      </div>
    </div>
  );
}
