"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ensureCart } from "@/lib/cart";
import { fail, type ActionResult } from "@/lib/result";

export async function toggleWishlistAction(productId: string): Promise<ActionResult & { inWishlist?: boolean }> {
  const product = await db.product.findFirst({ where: { id: productId, isActive: true }, select: { id: true } });
  if (!product) return fail("Product not found");
  const user = await getCurrentUser();
  const where = user ? { userId: user.id, productId } : { guestToken: (await ensureCart()).token, productId };
  const existing = await db.wishlist.findFirst({ where });
  if (existing) {
    await db.wishlist.delete({ where: { id: existing.id } });
  } else {
    await db.wishlist.create({ data: { ...where } });
  }
  revalidatePath("/", "layout");
  return { ok: true, inWishlist: !existing, message: existing ? "Removed from wishlist" : "Added to wishlist" };
}
