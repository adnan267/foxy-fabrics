import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { readCartToken } from "@/lib/cart";

export const getWishedIds = cache(async (): Promise<string[]> => {
  const user = await getCurrentUser();
  const token = await readCartToken();
  if (!user && !token) return [];
  const rows = await db.wishlist.findMany({ where: user ? { userId: user.id } : { guestToken: token! }, select: { productId: true } });
  return rows.map((r) => r.productId);
});
