import type { Metadata } from "next";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { loadCart } from "@/lib/cart";
import { evaluateCoupon } from "@/lib/pricing";
import { buildMetadata } from "@/lib/seo";
import { CartView } from "@/components/store/cart-view";

export const dynamic = "force-dynamic";
export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "Shopping Cart", path: "/cart", noindex: true });

export default async function CartPage() {
  const cart = await loadCart();
  let discount = 0;
  let couponCode: string | null = null;
  if (cart.couponCode) {
    const c = await evaluateCoupon(cart.couponCode, cart.subtotal);
    if (c.ok) { discount = c.discount; couponCode = c.code; }
  }
  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-4xl font-bold">Shopping Cart</h1>
      {cart.lines.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-14 text-center">
          <ShoppingBag className="mx-auto text-burgundy/50" size={48} />
          <p className="mt-3 text-xl font-semibold">Your cart is empty</p>
          <p className="text-sm text-muted">Looks like you haven&apos;t added anything yet.</p>
          <Link href="/shop" className="btn-primary mt-5">Start shopping</Link>
        </div>
      ) : (
        <CartView lines={cart.lines} subtotal={cart.subtotal} couponCode={couponCode} discount={discount} />
      )}
    </div>
  );
}
