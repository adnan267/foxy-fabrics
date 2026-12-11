import "server-only";
import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { effectivePrice, toNum } from "@/lib/money";
import { availableUnits } from "@/lib/stock";

export const CART_COOKIE = "ff_cart";

export async function readCartToken(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(CART_COOKIE)?.value ?? null;
}

/** Only call from server actions / route handlers (sets a cookie). */
export async function ensureCart(userId?: string | null) {
  const jar = await cookies();
  let token = jar.get(CART_COOKIE)?.value;
  let cart = token ? await db.cart.findUnique({ where: { token } }) : null;
  if (!cart) {
    token = randomBytes(24).toString("hex");
    cart = await db.cart.create({ data: { token, userId: userId ?? null } });
    jar.set(CART_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 90,
    });
  } else if (userId && !cart.userId) {
    cart = await db.cart.update({ where: { id: cart.id }, data: { userId } });
  }
  return cart;
}

export type CartLine = {
  id: string;
  productId: string;
  variantId: string | null;
  name: string;
  slug: string;
  imageUrl: string | null;
  variantLabel: string | null;
  sku: string | null;
  unitPrice: number;
  regularPrice: number;
  quantity: number;
  maxQty: number;
  lineTotal: number;
  problem: string | null;
};

export type CartData = { id: string | null; couponCode: string | null; lines: CartLine[]; itemCount: number; subtotal: number };

export const EMPTY_CART: CartData = { id: null, couponCode: null, lines: [], itemCount: 0, subtotal: 0 };

export async function loadCart(): Promise<CartData> {
  const token = await readCartToken();
  if (!token) return EMPTY_CART;
  const cart = await db.cart.findUnique({
    where: { token },
    include: {
      items: {
        orderBy: { createdAt: "asc" },
        include: {
          product: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } },
          variant: true,
        },
      },
    },
  });
  if (!cart) return EMPTY_CART;

  const lines: CartLine[] = cart.items.map((it) => {
    const p = it.product;
    const v = it.variant;
    const reg = v?.price ?? p.regularPrice;
    const sale = v ? (v.price ? v.salePrice : p.salePrice) : p.salePrice;
    const unit = effectivePrice(reg, sale);
    const max = availableUnits(p, v?.stockQuantity);
    let problem: string | null = null;
    if (!p.isActive) problem = "No longer available";
    else if (v && !v.isActive) problem = "This option is no longer available";
    else if (max <= 0) problem = "Out of stock";
    else if (it.quantity > max) problem = `Only ${max} left`;
    return {
      id: it.id,
      productId: p.id,
      variantId: v?.id ?? null,
      name: p.name,
      slug: p.slug,
      imageUrl: p.images[0]?.url ?? null,
      variantLabel: v ? [v.size, v.color].filter(Boolean).join(" / ") || v.name : null,
      sku: v?.sku ?? p.sku,
      unitPrice: unit,
      regularPrice: toNum(reg),
      quantity: it.quantity,
      maxQty: Math.max(max, 0),
      lineTotal: unit * it.quantity,
      problem,
    };
  });
  return {
    id: cart.id,
    couponCode: cart.couponCode,
    lines,
    itemCount: lines.reduce((s, l) => s + l.quantity, 0),
    subtotal: lines.reduce((s, l) => s + l.lineTotal, 0),
  };
}

export async function cartCount(): Promise<number> {
  const token = await readCartToken();
  if (!token) return 0;
  const agg = await db.cartItem.aggregate({ where: { cart: { token } }, _sum: { quantity: true } });
  return agg._sum.quantity ?? 0;
}
