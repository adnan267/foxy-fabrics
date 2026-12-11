type StockInput = { stockQuantity: number; stockStatus: "IN_STOCK" | "OUT_OF_STOCK" | "ON_BACKORDER" };

/** Units available to buy. Backorder products are treated as unlimited. */
export function availableUnits(p: StockInput, variantQty?: number | null): number {
  if (p.stockStatus === "OUT_OF_STOCK") return 0;
  if (p.stockStatus === "ON_BACKORDER") return 999;
  return variantQty ?? p.stockQuantity;
}
export const isInStock = (p: StockInput, variantQty?: number | null) => availableUnits(p, variantQty) > 0;
