"use client";
import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { toggleWishlistAction } from "@/actions/wishlist";

export function WishlistButton({ productId, initial = false, className = "" }: { productId: string; initial?: boolean; className?: string }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label={on ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={on}
      disabled={pending}
      onClick={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await toggleWishlistAction(productId);
          if (!r.ok) return void toast.error(r.message ?? "Something went wrong");
          setOn(!!r.inWishlist);
          toast.success(r.message);
          router.refresh();
        });
      }}
      className={`flex h-10 w-10 items-center justify-center rounded-full bg-white/90 shadow transition hover:scale-105 ${className}`}
    >
      <Heart size={18} className={on ? "text-burgundy" : "text-charcoal"} fill={on ? "currentColor" : "none"} />
    </button>
  );
}
