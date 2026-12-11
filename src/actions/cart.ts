"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ensureCart, loadCart, readCartToken } from "@/lib/cart";
import { availableUnits } from "@/lib/stock";
import { evaluateCoupon } from "@/lib/pricing";
import { fail, ok, type ActionResult } from "@/lib/result";

const addSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullish(),
  quantity: z.number().int().min(1).max(50).default(1),
});

export async function addToCartAction(input: unknown): Promise<ActionResult> {
  const parsed = addSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid request");
  const { productId, variantId, quantity } = parsed.data;
  const product = await db.product.findFirst({ where: { id: productId, isActive: true }, include: { variants: { where: { isActive: true } } } });
  if (!product) return fail("This product is no longer available");
  let variant = null as (typeof product.variants)[number] | null;
  if (product.variants.length) {
    if (!variantId) return fail("Please choose a size / color first");
    variant = product.variants.find((v) => v.id === variantId) ?? null;
    if (!variant) return fail("That option is not available");
  }
  const max = availableUnits(product, variant?.stockQuantity);
  if (max <= 0) return fail("Sorry, this item is out of stock");

  const user = await getCurrentUser();
  const cart = await ensureCart(user?.id);
  const existing = await db.cartItem.findFirst({ where: { cartId: cart.id, productId, variantId: variant?.id ?? null } });
  const newQty = (existing?.quantity ?? 0) + quantity;
  if (newQty > max) return fail(`Only ${max} available${existing ? ` (you already have ${existing.quantity} in your cart)` : ""}`);
  if (existing) await db.cartItem.update({ where: { id: existing.id }, data: { quantity: newQty } });
  else await db.cartItem.create({ data: { cartId: cart.id, productId, variantId: variant?.id ?? null, quantity } });
  revalidatePath("/", "layout");
  return ok("Added to cart");
}

async function ownItem(itemId: string) {
  const token = await readCartToken();
  if (!token) return null;
  return db.cartItem.findFirst({
    where: { id: itemId, cart: { token } },
    include: { product: true, variant: true },
  });
}

export async function updateCartItemAction(itemId: string, quantity: number): Promise<ActionResult> {
  const item = await ownItem(itemId);
  if (!item) return fail("Item not found");
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 50) return fail("Invalid quantity");
  if (quantity === 0) {
    await db.cartItem.delete({ where: { id: item.id } });
  } else {
    const max = availableUnits(item.product, item.variant?.stockQuantity);
    if (quantity > max) return fail(max > 0 ? `Only ${max} available` : "Out of stock");
    await db.cartItem.update({ where: { id: item.id }, data: { quantity } });
  }
  revalidatePath("/", "layout");
  return ok();
}

export async function removeCartItemAction(itemId: string): Promise<ActionResult> {
  const item = await ownItem(itemId);
  if (!item) return fail("Item not found");
  await db.cartItem.delete({ where: { id: item.id } });
  revalidatePath("/", "layout");
  return ok("Removed from cart");
}

export async function applyCouponAction(code: string): Promise<ActionResult> {
  const cartData = await loadCart();
  if (!cartData.id) return fail("Your cart is empty");
  const res = await evaluateCoupon(code, cartData.subtotal);
  if (!res.ok) return fail(res.error);
  await db.cart.update({ where: { id: cartData.id }, data: { couponCode: res.code } });
  revalidatePath("/", "layout");
  return ok(`Coupon ${res.code} applied`);
}

export async function removeCouponAction(): Promise<ActionResult> {
  const cartData = await loadCart();
  if (!cartData.id) return ok();
  await db.cart.update({ where: { id: cartData.id }, data: { couponCode: null } });
  revalidatePath("/", "layout");
  return ok("Coupon removed");
}
