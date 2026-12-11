"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth";
import { recalcProductRating } from "@/lib/admin/resources";
import { fail, ok, type ActionResult } from "@/lib/result";

export async function setReviewStatusAction(id: string, status: "APPROVED" | "REJECTED" | "PENDING"): Promise<ActionResult> {
  try { await assertAdmin("reviews"); } catch { return fail("You are not allowed to do that."); }
  if (!["APPROVED", "REJECTED", "PENDING"].includes(status)) return fail("Invalid status");
  try {
    const r = await db.review.update({ where: { id }, data: { status } });
    await recalcProductRating(r.productId);
    revalidatePath("/", "layout");
    return ok(`Review ${status.toLowerCase()}`);
  } catch { return fail("Review not found"); }
}
