import type { Metadata } from "next";
import Link from "next/link";
import { Heart } from "lucide-react";
import { getWishedIds } from "@/lib/wishlist";
import { getCardsByIds } from "@/lib/queries";
import { buildMetadata } from "@/lib/seo";
import { ProductGrid } from "@/components/store/product-card";

export const dynamic = "force-dynamic";
export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "My Wishlist", path: "/wishlist", noindex: true });

export default async function WishlistPage() {
  const ids = await getWishedIds();
  const products = await getCardsByIds(ids);
  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-4xl font-bold">My Wishlist</h1>
      {products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-14 text-center"><Heart className="mx-auto text-burgundy/50" size={44} /><p className="mt-3 text-xl font-semibold">Your wishlist is empty</p><Link href="/shop" className="btn-primary mt-5">Browse products</Link></div>
      ) : <ProductGrid products={products} wishedIds={ids} />}
    </div>
  );
}
