"use client";
import { useTransition } from "react";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { addToCartAction } from "@/actions/cart";

export function QuickAdd({ productId, slug, hasVariants, inStock }: { productId: string; slug: string; hasVariants: boolean; inStock: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  if (!inStock) return <span className="flex min-h-10 w-full items-center justify-center rounded-md bg-gray-100 text-sm font-semibold text-gray-500">Out of stock</span>;
  if (hasVariants)
    return (
      <Link href={`/product/${slug}`} className="flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-burgundy text-sm font-semibold text-white hover:bg-burgundy-deep">
        <ShoppingCart size={16} /> Select Options
      </Link>
    );
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await addToCartAction({ productId, quantity: 1 });
          if (r.ok) { toast.success("Added to cart"); router.refresh(); } else toast.error(r.message ?? "Could not add to cart");
        })
      }
      className="flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-burgundy text-sm font-semibold text-white hover:bg-burgundy-deep disabled:opacity-60"
    >
      <ShoppingCart size={16} /> {pending ? "Adding…" : "Add to Cart"}
    </button>
  );
}
