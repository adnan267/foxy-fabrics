import type { Metadata } from "next";
import { Breadcrumbs, Listing, type ListingParams } from "@/components/store/listing";
import { buildMetadata } from "@/lib/seo";
import { categoryIdsWithDescendants, searchProducts } from "@/lib/queries";
import { db } from "@/lib/db";
import { getWishedIds } from "@/lib/wishlist";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: Promise<ListingParams> }): Promise<Metadata> {
  const sp = await searchParams;
  return buildMetadata({ title: sp.q ? `Search: ${sp.q}` : "Shop All Products", description: "Browse all Foxy Fabrics products: suits, bedding, bathrobes and more.", path: "/shop", noindex: !!(sp.q || sp.page || sp.min || sp.max || sp.sort || sp.flag) });
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<ListingParams> }) {
  const sp = await searchParams;
  let categoryIds: string[] | undefined;
  if (sp.category) {
    const cat = await db.category.findUnique({ where: { slug: sp.category }, select: { id: true } });
    if (cat) categoryIds = await categoryIdsWithDescendants(cat.id);
  }
  const num = (v?: string) => (v && !Number.isNaN(Number(v)) ? Number(v) : undefined);
  const [result, wished] = await Promise.all([
    searchProducts({ q: sp.q?.trim().slice(0, 80), categoryIds, min: num(sp.min), max: num(sp.max), sort: sp.sort, page: num(sp.page), flag: sp.flag === "new" || sp.flag === "featured" || sp.flag === "sale" ? sp.flag : undefined }),
    getWishedIds(),
  ]);
  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Shop" }]} />
      <h1 className="mb-6 text-4xl font-bold">{sp.q ? `Results for “${sp.q}”` : "Shop"}</h1>
      <Listing basePath="/shop" params={sp} result={result} wishedIds={wished} />
    </div>
  );
}
