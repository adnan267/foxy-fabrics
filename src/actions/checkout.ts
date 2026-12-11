"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { randomInt } from "crypto";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { loadCart } from "@/lib/cart";
import { evaluateCoupon, computeShipping } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { sendMail } from "@/lib/mailer";
import { runInBackground } from "@/lib/background";
import { formatPrice } from "@/lib/money";
import { PAYMENT_METHOD_LABEL } from "@/lib/constants";
import { checkoutSchema } from "@/lib/checkout-schema";
import { fail, ok, zodErrors, type ActionResult } from "@/lib/result";


const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeOrderNumber() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  let r = "";
  for (let i = 0; i < 5; i++) r += ALPHABET[randomInt(ALPHABET.length)];
  return `FF-${ymd}-${r}`;
}

class StockError extends Error {}

export async function placeOrderAction(input: unknown): Promise<ActionResult> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) return fail("Please fix the highlighted fields", zodErrors(parsed.error));
  const d = parsed.data;
  if (!(await rateLimit(`checkout:${await clientIp()}`, 10, 3600))) return fail("Too many orders from this connection. Please try again later.");

  const settings = await getSettings();
  const methodCfg = {
    COD: settings.payment.cod,
    BANK_TRANSFER: settings.payment.bankTransfer,
    JAZZCASH: settings.payment.jazzcash,
    EASYPAISA: settings.payment.easypaisa,
  }[d.paymentMethod];
  if (!methodCfg.enabled) return fail("This payment method is not available");

  const cart = await loadCart();
  if (!cart.id || cart.lines.length === 0) return fail("Your cart is empty");
  const bad = cart.lines.find((l) => l.problem);
  if (bad) return fail(`${bad.name}: ${bad.problem}. Please update your cart.`);

  const subtotal = cart.subtotal;
  let discount = 0;
  let couponCode: string | null = null;
  if (cart.couponCode) {
    const c = await evaluateCoupon(cart.couponCode, subtotal);
    if (c.ok) {
      discount = c.discount;
      couponCode = c.code;
    }
  }
  const ship = await computeShipping(d.province, subtotal - discount);
  const total = subtotal - discount + ship.fee;
  const user = await getCurrentUser();
  const hasRef = !!d.paymentReference && d.paymentMethod !== "COD";

  // Cloudflare D1 has no interactive transactions, so stock is reserved with guarded atomic updates
  // and undone (compensated) if any later step fails. Each guarded UPDATE is atomic on its own,
  // so two shoppers can never both take the last unit.
  const undo: (() => Promise<unknown>)[] = [];
  const rollback = async () => {
    for (const fn of undo.reverse()) {
      try { await fn(); } catch (e) { console.error("[checkout] rollback step failed", e); }
    }
  };

  try {
    for (const l of cart.lines) {
      if (l.variantId) {
        const r = await db.productVariant.updateMany({ where: { id: l.variantId, stockQuantity: { gte: l.quantity } }, data: { stockQuantity: { decrement: l.quantity } } });
        if (r.count === 0) throw new StockError(`${l.name} is no longer available in the requested quantity`);
        undo.push(() => db.productVariant.updateMany({ where: { id: l.variantId! }, data: { stockQuantity: { increment: l.quantity } } }));
      } else {
        const p = await db.product.findUniqueOrThrow({ where: { id: l.productId }, select: { stockStatus: true } });
        if (p.stockStatus === "IN_STOCK") {
          const r = await db.product.updateMany({ where: { id: l.productId, stockQuantity: { gte: l.quantity } }, data: { stockQuantity: { decrement: l.quantity } } });
          if (r.count === 0) throw new StockError(`${l.name} is no longer available in the requested quantity`);
          undo.push(() => db.product.updateMany({ where: { id: l.productId }, data: { stockQuantity: { increment: l.quantity } } }));
        }
      }
    }
    if (couponCode) {
      const c = await db.coupon.findUniqueOrThrow({ where: { code: couponCode } });
      const r = await db.coupon.updateMany({
        where: { id: c.id, ...(c.usageLimit !== null ? { usedCount: { lt: c.usageLimit } } : {}) },
        data: { usedCount: { increment: 1 } },
      });
      if (r.count === 0) throw new StockError("This coupon has just reached its usage limit. Please remove it and try again.");
      undo.push(() => db.coupon.updateMany({ where: { id: c.id }, data: { usedCount: { decrement: 1 } } }));
    }
  } catch (e) {
    await rollback();
    if (e instanceof StockError) return fail(e.message);
    console.error("[checkout] reserve failed", e);
    return fail("We could not place your order. Please try again.");
  }

  let order: { id: string; orderNumber: string } | null = null;
  for (let attempt = 0; attempt < 5 && !order; attempt++) {
    const orderNumber = makeOrderNumber();
    try {
      order = await db.order.create({
        data: {
          orderNumber,
          userId: user?.id ?? null,
          customerName: d.name,
          email: d.email,
          phone: d.phone,
          addressLine1: d.addressLine1,
          addressLine2: d.addressLine2 || null,
          city: d.city,
          province: d.province,
          postalCode: d.postalCode || null,
          notes: d.notes || null,
          paymentMethod: d.paymentMethod,
          paymentStatus: hasRef ? "PENDING_VERIFICATION" : "UNPAID",
          subtotal,
          shippingFee: ship.fee,
          discountTotal: discount,
          total,
          couponCode,
          whatsappOptIn: d.whatsappOptIn,
          items: {
            create: cart.lines.map((l) => ({
              productId: l.productId,
              variantId: l.variantId,
              name: l.name,
              variantLabel: l.variantLabel,
              sku: l.sku,
              imageUrl: l.imageUrl,
              unitPrice: l.unitPrice,
              quantity: l.quantity,
              lineTotal: l.lineTotal,
            })),
          },
          payments: {
            create: { method: d.paymentMethod, status: hasRef ? "PENDING_VERIFICATION" : "UNPAID", amount: total, reference: d.paymentReference || null },
          },
        },
        select: { id: true, orderNumber: true },
      });
    } catch (e) {
      const code = (e as { code?: string })?.code;
      if (code === "P2002") continue; // order number collision -> retry
      // A partial order may exist if a nested insert failed halfway: remove it (items/payments cascade).
      await db.order.deleteMany({ where: { orderNumber } }).catch(() => {});
      await rollback();
      console.error("[checkout] create failed", e);
      return fail("We could not place your order. Please try again.");
    }
  }
  if (!order) {
    await rollback();
    return fail("We could not place your order. Please try again.");
  }

  // Order is saved. The rest is bookkeeping and must never fail the checkout.
  try {
    for (const l of cart.lines) await db.product.update({ where: { id: l.productId }, data: { soldCount: { increment: l.quantity } } });
    await db.cartItem.deleteMany({ where: { cartId: cart.id! } });
    await db.cart.update({ where: { id: cart.id! }, data: { couponCode: null } });
  } catch (e) {
    console.error("[checkout] post-order bookkeeping failed", e);
  }

  (await cookies()).set("ff_last_order", order.orderNumber, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 48, secure: process.env.NODE_ENV === "production" });
  revalidatePath("/", "layout");

  // Best-effort confirmation email (only sent if RESEND_API_KEY is configured).
  runInBackground(sendMail(
    d.email,
    `Your Foxy Fabrics order ${order.orderNumber}`,
    `<p>Hi ${escapeHtml(d.name)},</p><p>Thank you for your order. Your tracking reference is <b>${order.orderNumber}</b>.</p>
     <p>Total: <b>${formatPrice(total)}</b> (${PAYMENT_METHOD_LABEL[d.paymentMethod]})</p>
     <p>Track your order any time at ${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/track-order</p>`,
  ));

  return ok("Order placed", { id: order.id, redirectTo: `/order/${order.orderNumber}` });
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
