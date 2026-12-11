"use server";

import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/result";

export async function toggleCustomerAction(id: string, active: boolean): Promise<ActionResult> {
  try { await assertAdmin("customers"); } catch { return fail("You are not allowed to do that."); }
  const r = await db.user.updateMany({ where: { id, type: "CUSTOMER" }, data: { isActive: active } });
  return r.count ? ok(active ? "Customer unblocked" : "Customer blocked") : fail("Customer not found");
}
