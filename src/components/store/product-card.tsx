import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/money";
import type { ProductCardData } from "@/lib/serialize";
import { Stars } from "./stars";
import { WishlistButton } from "./wishlist-button";
import { QuickAdd } from "./quick-add";

export function ProductCard({ p, wished = false, priority = false }: { p: ProductCardData; wished?: boolean; priority?: boolean }) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-line bg-white transition hover:shadow-lg">
      <div className="relative aspect-square overflow-hidden bg-cream">
        <Link href={`/product/${p.slug}`} aria-label={p.name}>
          {p.image ? (
            <>
              <Image src={p.image} alt={p.name} fill sizes="(min-width:1024px) 25vw, 50vw" priority={priority} className={`object-cover transition duration-500 ${p.image2 ? "group-hover:opacity-0" : "group-hover:scale-105"}`} />
              {p.image2 && <Image src={p.image2} alt="" fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover opacity-0 transition duration-500 group-hover:opacity-100" />}
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted">No image</div>
          )}
        </Link>
        {p.discount > 0 && <span className="absolute left-2 top-2 rounded bg-burgundy px-2 py-0.5 text-xs font-bold text-white">-{p.discount}%</span>}
        {p.isNew && p.discount === 0 && <span className="absolute left-2 top-2 rounded bg-gold px-2 py-0.5 text-xs font-bold text-charcoal">NEW</span>}
        <WishlistButton productId={p.id} initial={wished} className="absolute right-2 top-2" />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <Link href={`/product/${p.slug}`} className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold hover:text-burgundy">{p.name}</Link>
        <div className="flex items-center gap-1.5 text-xs text-muted">
          {p.reviewCount > 0 ? (<><Stars value={p.rating} /><span>({p.rating.toFixed(1)}) · {p.reviewCount} review{p.reviewCount === 1 ? "" : "s"}</span></>) : <span>No reviews yet</span>}
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-base font-bold text-burgundy">{formatPrice(p.price)}</span>
          {p.discount > 0 && <span className="text-xs text-muted line-through">{formatPrice(p.regularPrice)}</span>}
        </div>
        <span className={`text-xs font-medium ${p.inStock ? "text-emerald-700" : "text-red-700"}`}>{p.inStock ? "In stock" : "Out of stock"}</span>
        <div className="mt-auto pt-2"><QuickAdd productId={p.id} slug={p.slug} hasVariants={p.hasVariants} inStock={p.inStock} /></div>
      </div>
    </div>
  );
}

export function ProductGrid({ products, wishedIds = [] }: { products: ProductCardData[]; wishedIds?: string[] }) {
  const set = new Set(wishedIds);
  return (
    <div className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
      {products.map((p, i) => <ProductCard key={p.id} p={p} wished={set.has(p.id)} priority={i < 4} />)}
    </div>
  );
}
