"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth";
import { RESOURCES } from "@/lib/admin/resources";
import { parseFields } from "@/lib/admin/parse";
import { fail, ok, type ActionResult } from "@/lib/result";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const delegate = (model: string) => (db as any)[model];

async function guard(key: string) {
  const r = RESOURCES[key];
  if (!r) throw new Error("Unknown resource");
  await assertAdmin(r.permission);
  return r;
}

function friendly(e: unknown): string {
  const code = (e as { code?: string })?.code;
  if (code === "P2002") return "That value already exists (it must be unique).";
  if (code === "P2003") return "A selected related item no longer exists.";
  if (code === "P2025") return "That record no longer exists.";
  console.error("[admin resource]", e);
  return "Could not save. Please check the values and try again.";
}

export async function saveResourceAction(key: string, id: string | null, fd: FormData): Promise<ActionResult> {
  let r;
  try { r = await guard(key); } catch { return fail("You are not allowed to do that."); }
  if (!id && r.canCreate === false) return fail("Creating new records is not allowed here.");
  const fields = await r.fields();
  const { data, errors } = parseFields(fields, fd, { slugFrom: r.slugFrom });
  if (key === "coupons" && typeof data.code === "string") data.code = data.code.toUpperCase().replace(/\s+/g, "");
  if (key === "menus" && !data.categoryId && !data.url && !data.parentId) errors.url = "Choose a category or enter a URL";
  if (key === "reviews" && typeof data.rating === "number" && (data.rating < 1 || data.rating > 5)) errors.rating = "Rating must be between 1 and 5";
  if (key === "coupons" && data.discountType === "PERCENT" && typeof data.discountValue === "number" && data.discountValue > 100) errors.discountValue = "Percentage cannot exceed 100";
  if (key === "menus" && id && data.parentId === id) errors.parentId = "An item cannot be its own parent";
  if (key === "categories" && id && data.parentId === id) errors.parentId = "A category cannot be its own parent";
  if (Object.keys(errors).length) return fail("Please fix the highlighted fields", errors);
  // Defaults for nullable numeric fields that are NOT NULL in the DB.
  if (data.sortOrder === null) data.sortOrder = 0;
  for (const k of ["startsAt", "expiresAt", "endsAt"]) if (k in data && data[k] === null) data[k] = null;
  try {
    const row = id ? await delegate(r.model).update({ where: { id }, data }) : await delegate(r.model).create({ data });
    if (r.afterSave) await r.afterSave(row);
    revalidatePath("/", "layout");
    return ok(id ? "Saved" : "Created", { id: row.id, redirectTo: `/admin/${key}` });
  } catch (e) {
    return fail(friendly(e));
  }
}

export async function deleteResourceAction(key: string, id: string): Promise<ActionResult> {
  let r;
  try { r = await guard(key); } catch { return fail("You are not allowed to do that."); }
  if (r.canDelete === false) return fail("Deleting is not allowed here.");
  try {
    const row = await delegate(r.model).delete({ where: { id } });
    if (r.afterDelete) await r.afterDelete(row);
    revalidatePath("/", "layout");
    return ok("Deleted");
  } catch (e) {
    return fail(friendly(e));
  }
}

export async function toggleActiveAction(key: string, id: string, field: "isActive" | "isPublished", value: boolean): Promise<ActionResult> {
  let r;
  try { r = await guard(key); } catch { return fail("You are not allowed to do that."); }
  const fields = await r.fields();
  if (!fields.some((f) => f.name === field)) return fail("Not supported");
  try {
    await delegate(r.model).update({ where: { id }, data: { [field]: value } });
    revalidatePath("/", "layout");
    return ok(value ? "Enabled" : "Disabled");
  } catch (e) { return fail(friendly(e)); }
}
