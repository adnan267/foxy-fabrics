"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "@/lib/constants";
import { fail, ok, zodErrors, type ActionResult } from "@/lib/result";

const schema = z.object({
  status: z.enum(ORDER_STATUSES),
  paymentStatus: z.enum(PAYMENT_STATUSES),
  trackingCourier: z.string().trim().max(60).optional(),
  trackingNumber: z.string().trim().max(60).optional(),
  adminNotes: z.string().trim().max(2000).optional(),
});
const DEAD = new Set(["CANCELLED", "RETURNED"]);

export async function updateOrderAction(id: string, fd: FormData): Promise<ActionResult> {
  try { await assertAdmin("orders"); } catch { return fail("You are not allowed to do that."); }
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return fail("Please check the form", zodErrors(parsed.error));
  const d = parsed.data;
  try {
    const order = await db.order.findUnique({ where: { id }, include: { items: true } });
    if (!order) return fail("Order not found");
    const wasDead = DEAD.has(order.status);
    const isDead = DEAD.has(d.status);
    // D1 has no interactive transactions. Claim the status change first with a guarded update:
    // if two admins (or a double click) race, only one of them gets count 1 and restocks.
    const claimed = await db.order.updateMany({
      where: { id, status: order.status },
      data: { status: d.status, paymentStatus: d.paymentStatus, trackingCourier: d.trackingCourier || null, trackingNumber: d.trackingNumber || null, adminNotes: d.adminNotes || null },
    });
    if (claimed.count === 0) return fail("This order was changed by someone else. Reload the page and try again.");
    // Return stock when an order is cancelled/returned; take it back out if it is re-activated.
    if (wasDead !== isDead) {
      const sign = isDead ? 1 : -1;
      for (const it of order.items) {
        if (it.variantId) await db.productVariant.updateMany({ where: { id: it.variantId }, data: { stockQuantity: { increment: sign * it.quantity } } });
        else if (it.productId) {
          const p = await db.product.findUnique({ where: { id: it.productId }, select: { stockStatus: true } });
          if (p?.stockStatus === "IN_STOCK") await db.product.updateMany({ where: { id: it.productId }, data: { stockQuantity: { increment: sign * it.quantity } } });
        }
        if (it.productId) await db.product.updateMany({ where: { id: it.productId }, data: { soldCount: { increment: -sign * it.quantity } } });
      }
    }
    const pay = await db.payment.findFirst({ where: { orderId: id }, orderBy: { createdAt: "desc" } });
    if (pay) await db.payment.update({ where: { id: pay.id }, data: { status: d.paymentStatus, paidAt: d.paymentStatus === "PAID" ? pay.paidAt ?? new Date() : null } });
    revalidatePath("/admin/orders");
    return ok("Order updated");
  } catch (e) {
    console.error("[updateOrder]", e);
    return fail("Could not update the order.");
  }
}
