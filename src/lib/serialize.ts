import { discountPercent, effectivePrice, toNum } from "@/lib/money";
import { isInStock } from "@/lib/stock";
import type { Prisma } from "@/generated/prisma/client";

export const productCardArgs = {
  include: {
    images: { orderBy: { sortOrder: "asc" }, take: 2 },
    variants: { where: { isActive: true }, select: { id: true, stockQuantity: true } },
  },
} satisfies Prisma.ProductDefaultArgs;

export type ProductCardRow = Prisma.ProductGetPayload<typeof productCardArgs>;

export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  image: string | null;
  image2: string | null;
  regularPrice: number;
  price: number;
  discount: number;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  isNew: boolean;
  hasVariants: boolean;
};

export function toCard(p: ProductCardRow): ProductCardData {
  const hasVariants = p.variants.length > 0;
  const variantStock = hasVariants ? p.variants.reduce((s, v) => s + v.stockQuantity, 0) : null;
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    image: p.images[0]?.url ?? null,
    image2: p.images[1]?.url ?? null,
    regularPrice: toNum(p.regularPrice),
    price: effectivePrice(p.regularPrice, p.salePrice),
    discount: discountPercent(p.regularPrice, p.salePrice),
    rating: toNum(p.ratingAverage),
    reviewCount: p.reviewCount,
    inStock: isInStock(p, variantStock),
    isNew: p.isNewArrival,
    hasVariants,
  };
}
