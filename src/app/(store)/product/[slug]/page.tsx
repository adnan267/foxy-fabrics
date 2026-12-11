import { parseList } from "@/lib/list";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { buildMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/settings";
import { discountPercent, effectivePrice, toNum } from "@/lib/money";
import { availableUnits } from "@/lib/stock";
import { productCardArgs, toCard } from "@/lib/serialize";
import { getWishedIds } from "@/lib/wishlist";
import { Breadcrumbs } from "@/components/store/listing";
import { JsonLd } from "@/components/store/json-ld";
import { ProductGallery } from "@/components/store/product-gallery";
import { PurchasePanel } from "@/components/store/purchase-panel";
import { ProductGrid } from "@/components/store/product-card";
import { ReviewForm } from "@/components/store/review-form";
import { Stars } from "@/components/store/stars";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

async function getProduct(slug: string) {
  return db.product.findFirst({
    where: { slug, isActive: true },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
      attributes: { orderBy: { sortOrder: "asc" } },
      categories: { include: { parent: true } },
      reviews: { where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return {};
  return buildMetadata({ title: p.seoTitle || p.name, description: p.seoDescription || p.shortDescription || p.description?.slice(0, 160), path: `/product/${p.slug}`, image: p.images[0]?.url });
}

export default async function ProductPage({ params }: Props) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const [wishedIds, user] = await Promise.all([getWishedIds(), getCurrentUser()]);
  const catIds = p.categories.map((c) => c.id);
  const related = catIds.length
    ? (await db.product.findMany({ where: { isActive: true, id: { not: p.id }, categories: { some: { id: { in: catIds } } } }, take: 4, orderBy: { soldCount: "desc" }, ...productCardArgs })).map(toCard)
    : [];

  const price = effectivePrice(p.regularPrice, p.salePrice);
  const regular = toNum(p.regularPrice);
  const variants = p.variants.map((v) => {
    const reg = v.price ?? p.regularPrice;
    const sale = v.price ? v.salePrice : p.salePrice;
    return { id: v.id, name: v.name, size: v.size, color: v.color, colorHex: v.colorHex, price: effectivePrice(reg, sale), regularPrice: toNum(reg), stock: availableUnits(p, v.stockQuantity) };
  });
  const totalStock = variants.length ? variants.reduce((s, v) => s + v.stock, 0) : availableUnits(p);
  const cat = p.categories[0];
  const crumbs = [{ name: "Home", href: "/" }, ...(cat ? [{ name: cat.name, href: `/category/${cat.slug}` }] : []), { name: p.name }];
  const rating = toNum(p.ratingAverage);

  return (
    <div className="container-page py-8">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, ...("href" in c && c.href ? { item: `${siteUrl()}${c.href}` } : {}) })) }} />
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.shortDescription || p.description || undefined,
        image: p.images.map((i) => i.url), sku: p.sku || p.id, url: `${siteUrl()}/product/${p.slug}`,
        brand: { "@type": "Brand", name: "Foxy Fabrics" },
        offers: { "@type": "Offer", priceCurrency: "PKR", price: price.toFixed(2), availability: totalStock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: `${siteUrl()}/product/${p.slug}` },
        ...(p.reviewCount > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: rating.toFixed(1), reviewCount: p.reviewCount } } : {}),
      }} />
      <Breadcrumbs items={crumbs} />
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <ProductGallery images={p.images.map((i) => ({ url: i.url, alt: i.alt }))} name={p.name} />
        <div className="space-y-5">
          <div>
            <h1 className="text-4xl font-bold leading-tight">{p.name}</h1>
            <div className="mt-2 flex items-center gap-2 text-sm text-muted">
              {p.reviewCount > 0 ? <><Stars value={rating} size={16} /><a href="#reviews" className="hover:underline">{rating.toFixed(1)} · {p.reviewCount} review{p.reviewCount === 1 ? "" : "s"}</a></> : <a href="#reviews" className="hover:underline">Be the first to review</a>}
              {p.sku && <span>· SKU {p.sku}</span>}
            </div>
          </div>
          {p.shortDescription && <p className="text-charcoal/80">{p.shortDescription}</p>}
          <PurchasePanel productId={p.id} basePrice={price} baseRegular={regular} baseStock={availableUnits(p)} variants={variants} wished={wishedIds.includes(p.id)} />
          {discountPercent(p.regularPrice, p.salePrice) > 0 && <p className="text-sm font-medium text-burgundy">You save {discountPercent(p.regularPrice, p.salePrice)}% on this item.</p>}
          {parseList(p.tagsCsv).length > 0 && <div className="flex flex-wrap gap-2 pt-2">{parseList(p.tagsCsv).map((t) => <span key={t} className="rounded-full bg-cream px-3 py-1 text-xs text-muted">#{t}</span>)}</div>}
        </div>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[2fr_1fr]">
        <section aria-labelledby="desc">
          <h2 id="desc" className="mb-3 text-2xl font-bold">Description</h2>
          {p.description ? <div className="prose-ff whitespace-pre-line text-charcoal/90">{p.description}</div> : <p className="text-muted">No description yet.</p>}
        </section>
        {p.attributes.length > 0 && (
          <section aria-labelledby="specs">
            <h2 id="specs" className="mb-3 text-2xl font-bold">Specifications</h2>
            <dl className="divide-y divide-line rounded-xl border border-line">{p.attributes.map((a) => <div key={a.id} className="flex justify-between gap-4 px-4 py-2.5 text-sm"><dt className="font-medium">{a.name}</dt><dd className="text-right text-muted">{a.value}</dd></div>)}</dl>
          </section>
        )}
      </div>

      <section id="reviews" className="mt-12 scroll-mt-32" aria-labelledby="rev-h">
        <h2 id="rev-h" className="mb-4 text-2xl font-bold">Customer Reviews</h2>
        <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <div className="space-y-4">
            {p.reviews.length === 0 && <p className="text-muted">No reviews yet. Share your experience!</p>}
            {p.reviews.map((r) => (
              <article key={r.id} className="rounded-xl border border-line p-4">
                <div className="flex flex-wrap items-center gap-2"><Stars value={r.rating} /><span className="font-semibold">{r.customerName}</span>{r.verifiedPurchase && <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><BadgeCheck size={14} /> Verified purchase</span>}</div>
                {r.title && <p className="mt-1 font-semibold">{r.title}</p>}
                <p className="mt-1 text-sm text-charcoal/90">{r.body}</p>
                <time className="mt-2 block text-xs text-muted" dateTime={r.createdAt.toISOString()}>{r.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</time>
              </article>
            ))}
          </div>
          <div className="rounded-xl bg-cream p-5"><h3 className="mb-3 text-xl font-bold">Write a review</h3><ReviewForm productId={p.id} defaultName={user?.name} defaultEmail={user?.email} /></div>
        </div>
      </section>

      {related.length > 0 && (<section className="mt-14" aria-labelledby="rel"><h2 id="rel" className="mb-5 text-3xl font-bold">You may also like</h2><ProductGrid products={related} wishedIds={wishedIds} /></section>)}
    </div>
  );
}
