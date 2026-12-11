import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs, Listing, type ListingParams } from "@/components/store/listing";
import { JsonLd } from "@/components/store/json-ld";
import { buildMetadata } from "@/lib/seo";
import { categoryIdsWithDescendants, searchProducts } from "@/lib/queries";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/settings";
import { getWishedIds } from "@/lib/wishlist";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<ListingParams> };

async function getCategory(slug: string) {
  return db.category.findFirst({ where: { slug, isActive: true }, include: { parent: true, children: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } } });
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const c = await getCategory(slug);
  if (!c) return {};
  return buildMetadata({ title: c.seoTitle || c.name, description: c.seoDescription || c.description, path: `/category/${c.slug}`, image: c.imageUrl, noindex: !!(sp.page || sp.q || sp.min || sp.max || sp.sort || sp.flag) });
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const cat = await getCategory(slug);
  if (!cat) notFound();
  const ids = await categoryIdsWithDescendants(cat.id);
  const num = (v?: string) => (v && !Number.isNaN(Number(v)) ? Number(v) : undefined);
  const [result, wished] = await Promise.all([
    searchProducts({ q: sp.q?.trim().slice(0, 80), categoryIds: ids, min: num(sp.min), max: num(sp.max), sort: sp.sort, page: num(sp.page), flag: sp.flag === "new" || sp.flag === "featured" || sp.flag === "sale" ? sp.flag : undefined }),
    getWishedIds(),
  ]);
  const crumbs = [{ name: "Home", href: "/" }, ...(cat.parent ? [{ name: cat.parent.name, href: `/category/${cat.parent.slug}` }] : []), { name: cat.name }];
  return (
    <div className="container-page py-8">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, ...("href" in c && c.href ? { item: `${siteUrl()}${c.href}` } : {}) })) }} />
      <Breadcrumbs items={crumbs} />
      <h1 className="text-4xl font-bold">{cat.name}</h1>
      {cat.description && <p className="mt-2 max-w-2xl text-muted">{cat.description}</p>}
      {cat.children.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">{cat.children.map((c) => <Link key={c.id} href={`/category/${c.slug}`} className="rounded-full border border-line px-4 py-1.5 text-sm hover:border-burgundy hover:text-burgundy">{c.name}</Link>)}</div>
      )}
      <div className="mt-6"><Listing basePath={`/category/${cat.slug}`} params={sp} result={result} wishedIds={wished} hiddenCategory /></div>
    </div>
  );
}
