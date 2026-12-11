import { parseList } from "@/lib/list";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("products");
  const { id } = await params;
  const [p, cats] = await Promise.all([
    db.product.findUnique({ where: { id }, include: { categories: true, images: { orderBy: { sortOrder: "asc" } }, variants: { orderBy: { sortOrder: "asc" } }, attributes: { orderBy: { sortOrder: "asc" } } } }),
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
  ]);
  if (!p) notFound();
  const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));
  return (
    <>
      <PageHeader title={`Edit: ${p.name}`} subtitle={`/product/${p.slug}`} />
      <ProductForm id={p.id} categories={cats.map((c) => ({ value: c.id, label: c.name }))} values={{
        name: p.name, slug: p.slug, sku: p.sku, shortDescription: p.shortDescription, description: p.description,
        regularPrice: s(p.regularPrice), salePrice: p.salePrice === null ? "" : s(p.salePrice), stockQuantity: p.stockQuantity, stockStatus: p.stockStatus,
        isActive: p.isActive, isFeatured: p.isFeatured, isNewArrival: p.isNewArrival, tags: parseList(p.tagsCsv), seoTitle: p.seoTitle, seoDescription: p.seoDescription,
        categoryIds: p.categories.map((c) => c.id),
        images: p.images.map((i) => ({ url: i.url, publicId: i.publicId, alt: i.alt })),
        variants: p.variants.map((v) => ({ id: v.id, name: v.name, size: v.size ?? "", color: v.color ?? "", colorHex: v.colorHex ?? "", price: v.price === null ? "" : s(v.price), salePrice: v.salePrice === null ? "" : s(v.salePrice), stockQuantity: String(v.stockQuantity), sku: v.sku ?? "", isActive: v.isActive })),
        attributes: p.attributes.map((a) => ({ name: a.name, value: a.value })),
      }} />
    </>
  );
}
