"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth";
import { fail, ok, zodErrors, type ActionResult } from "@/lib/result";
import type { Prisma } from "@/generated/prisma/client";

const TYPES = ["HERO", "CATEGORIES", "BENEFITS", "FEATURED_PRODUCTS", "BANNERS", "REVIEWS", "NEWSLETTER"] as const;
const base = z.object({ title: z.string().trim().max(120).optional(), subtitle: z.string().trim().max(240).optional(), isActive: z.boolean() });
const lim = (v: FormDataEntryValue | null, def: number, max: number) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, max) : def; };

export async function saveHomepageSectionAction(id: string, fd: FormData): Promise<ActionResult> {
  try { await assertAdmin("content"); } catch { return fail("You are not allowed to do that."); }
  const section = await db.homepageSection.findUnique({ where: { id } });
  if (!section) return fail("Section not found");
  const parsed = base.safeParse({ title: fd.get("title") ?? "", subtitle: fd.get("subtitle") ?? "", isActive: fd.get("isActive") === "on" });
  if (!parsed.success) return fail("Please fix the highlighted fields", zodErrors(parsed.error));
  let config: Prisma.InputJsonObject = {};
  switch (section.type) {
    case "FEATURED_PRODUCTS": {
      const mode = String(fd.get("mode") ?? "featured");
      if (!["featured", "new", "bestsellers", "sale", "manual"].includes(mode)) return fail("Invalid product source");
      const ids = fd.getAll("productIds").map(String);
      const found = ids.length ? await db.product.findMany({ where: { id: { in: ids } }, select: { id: true } }) : [];
      if (mode === "manual" && found.length === 0) return fail("Select at least one product, or choose another product source.", { productIds: "Select at least one product" });
      config = { mode, limit: lim(fd.get("limit"), 8, 24), productIds: ids.filter((i) => found.some((f) => f.id === i)) };
      break;
    }
    case "CATEGORIES": {
      const mode = String(fd.get("mode") ?? "all");
      if (!["all", "manual"].includes(mode)) return fail("Invalid category source");
      const ids = fd.getAll("categoryIds").map(String);
      const found = ids.length ? await db.category.findMany({ where: { id: { in: ids } }, select: { id: true } }) : [];
      if (mode === "manual" && found.length === 0) return fail("Select at least one category, or choose “All top-level categories”.", { categoryIds: "Select at least one category" });
      config = { mode, limit: lim(fd.get("limit"), 6, 12), categoryIds: ids.filter((i) => found.some((f) => f.id === i)) };
      break;
    }
    case "BENEFITS": {
      const items: { icon: string; title: string; subtitle: string }[] = [];
      for (let i = 0; i < 6; i++) {
        const title = String(fd.get(`b_title_${i}`) ?? "").trim().slice(0, 60);
        if (!title) continue;
        const icon = String(fd.get(`b_icon_${i}`) ?? "truck");
        items.push({ icon: ["truck", "shield", "headset", "refresh"].includes(icon) ? icon : "truck", title, subtitle: String(fd.get(`b_sub_${i}`) ?? "").trim().slice(0, 80) });
      }
      config = { items };
      break;
    }
    case "BANNERS": {
      const groups = fd.getAll("groups").map(String).filter((g) => ["LATEST_COLLECTION", "SPECIAL_DISCOUNT", "BEDDING_COLLECTION", "SEASONAL_OFFER"].includes(g));
      config = { groups };
      break;
    }
    case "REVIEWS": config = { limit: lim(fd.get("limit"), 9, 20) }; break;
    case "NEWSLETTER": config = { buttonText: String(fd.get("buttonText") ?? "Subscribe").trim().slice(0, 30) || "Subscribe" }; break;
    default: config = {};
  }
  await db.homepageSection.update({ where: { id }, data: { title: parsed.data.title || null, subtitle: parsed.data.subtitle || null, isActive: parsed.data.isActive, config } });
  revalidatePath("/", "layout");
  return ok("Section saved");
}

export async function moveHomepageSectionAction(id: string, dir: -1 | 1): Promise<ActionResult> {
  try { await assertAdmin("content"); } catch { return fail("You are not allowed to do that."); }
  const all = await db.homepageSection.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } });
  const i = all.findIndex((s) => s.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= all.length) return ok();
  [all[i], all[j]] = [all[j], all[i]];
  await db.$transaction(all.map((s, idx) => db.homepageSection.update({ where: { id: s.id }, data: { sortOrder: idx + 1 } })));
  revalidatePath("/", "layout");
  return ok("Order updated");
}

export async function addHomepageSectionAction(fd: FormData): Promise<ActionResult> {
  try { await assertAdmin("content"); } catch { return fail("You are not allowed to do that."); }
  const type = String(fd.get("type"));
  if (!(TYPES as readonly string[]).includes(type)) return fail("Choose a section type", { type: "Choose a section type" });
  const count = await db.homepageSection.count();
  const defaults: Record<string, unknown> = {
    FEATURED_PRODUCTS: { mode: "new", limit: 8, productIds: [] }, CATEGORIES: { mode: "all", limit: 6, categoryIds: [] }, BENEFITS: { items: [] },
    BANNERS: { groups: [] }, REVIEWS: { limit: 9 }, NEWSLETTER: { buttonText: "Subscribe" }, HERO: {},
  };
  await db.homepageSection.create({
    data: { key: `${type.toLowerCase()}-${randomBytes(3).toString("hex")}`, type: type as (typeof TYPES)[number], title: String(fd.get("title") ?? "").trim().slice(0, 120) || null, sortOrder: count + 1, isActive: false, config: defaults[type] as Prisma.InputJsonObject },
  });
  revalidatePath("/", "layout");
  return ok("Section added (disabled until you turn it on)");
}

export async function deleteHomepageSectionAction(id: string): Promise<ActionResult> {
  try { await assertAdmin("content"); } catch { return fail("You are not allowed to do that."); }
  await db.homepageSection.deleteMany({ where: { id } });
  revalidatePath("/", "layout");
  return ok("Section deleted");
}
