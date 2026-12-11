import "server-only";
import { db } from "@/lib/db";
import { productCardArgs, toCard } from "@/lib/serialize";
import type { Prisma } from "@/generated/prisma/client";

export async function getCardsByIds(ids: string[]) {
  if (!ids.length) return [];
  const rows = await db.product.findMany({ where: { id: { in: ids }, isActive: true }, ...productCardArgs });
  const order = new Map(ids.map((id, i) => [id, i]));
  return rows.sort((a, b) => (order.get(a.id)! - order.get(b.id)!)).map(toCard);
}

export async function getCategoryTree() {
  const cats = await db.category.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  const top = cats.filter((c) => !c.parentId);
  return top.map((c) => ({ ...c, children: cats.filter((x) => x.parentId === c.id) }));
}

/** All category ids in the subtree rooted at `id` (the category itself + descendants). */
export async function categoryIdsWithDescendants(id: string): Promise<string[]> {
  const all = await db.category.findMany({ select: { id: true, parentId: true } });
  const out = [id];
  for (let i = 0; i < out.length; i++) for (const c of all) if (c.parentId === out[i]) out.push(c.id);
  return out;
}

export type ShopFilters = {
  q?: string;
  categoryIds?: string[];
  min?: number;
  max?: number;
  sort?: string;
  page?: number;
  perPage?: number;
  flag?: "new" | "featured" | "sale";
};

export async function searchProducts(f: ShopFilters) {
  const perPage = f.perPage ?? 12;
  const page = Math.max(1, f.page ?? 1);
  const where: Prisma.ProductWhereInput = { isActive: true };
  if (f.q) {
    where.OR = [
      { name: { contains: f.q } },
      { shortDescription: { contains: f.q } },
      { tagsCsv: { contains: f.q.toLowerCase() } },
      { sku: { equals: f.q } },
    ];
  }
  if (f.categoryIds?.length) where.categories = { some: { id: { in: f.categoryIds } } };
  if (f.min !== undefined || f.max !== undefined) {
    where.regularPrice = { ...(f.min !== undefined ? { gte: f.min } : {}), ...(f.max !== undefined ? { lte: f.max } : {}) };
  }
  if (f.flag === "new") where.isNewArrival = true;
  if (f.flag === "featured") where.isFeatured = true;
  if (f.flag === "sale") where.salePrice = { not: null };

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    f.sort === "price-asc" ? [{ regularPrice: "asc" }]
    : f.sort === "price-desc" ? [{ regularPrice: "desc" }]
    : f.sort === "popular" ? [{ soldCount: "desc" }, { createdAt: "desc" }]
    : f.sort === "rating" ? [{ ratingAverage: "desc" }, { reviewCount: "desc" }]
    : [{ createdAt: "desc" }];

  const [total, rows] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({ where, orderBy, skip: (page - 1) * perPage, take: perPage, ...productCardArgs }),
  ]);
  return { total, page, perPage, pages: Math.max(1, Math.ceil(total / perPage)), items: rows.map(toCard) };
}

export async function getPublicPage(slug: string) {
  return db.page.findFirst({ where: { slug, isPublished: true } });
}
