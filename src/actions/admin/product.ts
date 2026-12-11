"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth";
import { slugify } from "@/lib/money";
import { deleteImage } from "@/lib/storage";
import { fail, ok, zodErrors, type ActionResult } from "@/lib/result";

const money = z.preprocess((v) => (v === "" || v === null || v === undefined ? null : Number(v)), z.number().min(0, "Must be 0 or more").nullable());
const intNum = z.preprocess((v) => (v === "" || v === null || v === undefined ? 0 : Number(v)), z.number().int("Whole number").min(0, "Must be 0 or more"));
const opt = (n: number) => z.string().trim().max(n).optional().transform((v) => v || null);

const productSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(160),
  slug: z.string().trim().max(100).optional(),
  sku: opt(60),
  shortDescription: opt(500),
  description: opt(20000),
  regularPrice: z.preprocess((v) => Number(v === "" ? 0 : v), z.number().min(0, "Price must be 0 or more")),
  salePrice: money,
  stockQuantity: intNum,
  stockStatus: z.enum(["IN_STOCK", "OUT_OF_STOCK", "ON_BACKORDER"]),
  isActive: z.boolean(), isFeatured: z.boolean(), isNewArrival: z.boolean(),
  tags: z.string().optional(),
  seoTitle: opt(160), seoDescription: opt(320),
  categoryIds: z.array(z.string()),
});
const imageSchema = z.array(z.object({ url: z.string().regex(/^(https:\/\/|\/)/), publicId: z.string().nullish(), alt: z.string().max(200).nullish() })).max(20);
const variantSchema = z.array(z.object({
  id: z.string().nullish(), name: z.string().trim().min(1, "Every option needs a name").max(120),
  size: z.string().trim().max(40).nullish(), color: z.string().trim().max(60).nullish(),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullish().or(z.literal("")),
  price: money, salePrice: money, stockQuantity: intNum, sku: z.string().trim().max(60).nullish(), isActive: z.boolean(),
})).max(60);
const attrSchema = z.array(z.object({ name: z.string().trim().min(1).max(80), value: z.string().trim().min(1).max(300) })).max(40);

function jsonField<T extends z.ZodTypeAny>(fd: FormData, name: string, schema: T): z.infer<T> | null {
  try { const r = schema.safeParse(JSON.parse(String(fd.get(name) || "[]"))); return r.success ? r.data : null; } catch { return null; }
}

export async function saveProductAction(id: string | null, fd: FormData): Promise<ActionResult> {
  try { await assertAdmin("products"); } catch { return fail("You are not allowed to do that."); }
  const raw = {
    name: fd.get("name"), slug: fd.get("slug") ?? undefined, sku: fd.get("sku") ?? undefined,
    shortDescription: fd.get("shortDescription") ?? undefined, description: fd.get("description") ?? undefined,
    regularPrice: fd.get("regularPrice"), salePrice: fd.get("salePrice"), stockQuantity: fd.get("stockQuantity"),
    stockStatus: fd.get("stockStatus") || "IN_STOCK",
    isActive: fd.get("isActive") === "on", isFeatured: fd.get("isFeatured") === "on", isNewArrival: fd.get("isNewArrival") === "on",
    tags: fd.get("tags") ?? "", seoTitle: fd.get("seoTitle") ?? undefined, seoDescription: fd.get("seoDescription") ?? undefined,
    categoryIds: fd.getAll("categoryIds").map(String),
  };
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) return fail("Please fix the highlighted fields", zodErrors(parsed.error));
  const d = parsed.data;
  const images = jsonField(fd, "images", imageSchema);
  const variants = jsonField(fd, "variants", variantSchema);
  const attrs = jsonField(fd, "attributes", attrSchema);
  if (!images) return fail("Invalid image data. Re-upload the images and try again.");
  if (!variants) return fail("Please check the size / color options (every option needs a name and valid numbers).");
  if (!attrs) return fail("Please check the specifications (name and value are required).");
  const errors: Record<string, string> = {};
  if (d.isActive && d.regularPrice <= 0) errors.regularPrice = "Set a price above 0 before publishing the product";
  if (d.salePrice !== null && d.salePrice >= d.regularPrice) errors.salePrice = "Sale price must be lower than the regular price";
  for (const v of variants) {
    if (v.price !== null && v.salePrice !== null && v.salePrice >= v.price) { errors.variants = `Option "${v.name}": sale price must be lower than its price`; break; }
  }
  if (Object.keys(errors).length) return fail("Please fix the highlighted fields", errors);
  const slug = slugify(d.slug || d.name);
  if (!slug) return fail("Could not create a URL slug", { slug: "Enter a slug" });
  const tags = (d.tags ?? "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 20);

  try {
    const removedPublicIds: string[] = [];
    // D1 has no interactive transactions: validation is done up-front and the writes run in order.
    const productId = await (async () => {
      const tx = db;
      const data = {
        name: d.name, slug, sku: d.sku, shortDescription: d.shortDescription, description: d.description,
        regularPrice: d.regularPrice, salePrice: d.salePrice, stockQuantity: d.stockQuantity, stockStatus: d.stockStatus,
        isActive: d.isActive, isFeatured: d.isFeatured, isNewArrival: d.isNewArrival, tagsCsv: tags.join(","), seoTitle: d.seoTitle, seoDescription: d.seoDescription,
      };
      const p = id
        ? await tx.product.update({ where: { id }, data: { ...data, categories: { set: d.categoryIds.map((c) => ({ id: c })) } } })
        : await tx.product.create({ data: { ...data, categories: { connect: d.categoryIds.map((c) => ({ id: c })) } } });

      // images
      const existing = await tx.productImage.findMany({ where: { productId: p.id } });
      const keep = new Set(images.map((i) => i.url));
      for (const e of existing) if (!keep.has(e.url)) { await tx.productImage.delete({ where: { id: e.id } }); if (e.publicId) removedPublicIds.push(e.publicId); }
      for (let i = 0; i < images.length; i++) {
        const im = images[i];
        const e = existing.find((x) => x.url === im.url);
        if (e) await tx.productImage.update({ where: { id: e.id }, data: { sortOrder: i, alt: im.alt || null } });
        else await tx.productImage.create({ data: { productId: p.id, url: im.url, publicId: im.publicId || null, alt: im.alt || null, sortOrder: i } });
      }
      // variants
      const exV = await tx.productVariant.findMany({ where: { productId: p.id }, select: { id: true } });
      const keepV = new Set(variants.map((v) => v.id).filter(Boolean) as string[]);
      const gone = exV.filter((v) => !keepV.has(v.id)).map((v) => v.id);
      if (gone.length) await tx.productVariant.deleteMany({ where: { id: { in: gone } } });
      for (let i = 0; i < variants.length; i++) {
        const v = variants[i];
        const vd = { name: v.name, size: v.size || null, color: v.color || null, colorHex: v.colorHex || null, price: v.price, salePrice: v.salePrice, stockQuantity: v.stockQuantity, sku: v.sku || null, isActive: v.isActive, sortOrder: i };
        if (v.id && exV.some((x) => x.id === v.id)) await tx.productVariant.update({ where: { id: v.id }, data: vd });
        else await tx.productVariant.create({ data: { ...vd, productId: p.id } });
      }
      // attributes
      await tx.productAttribute.deleteMany({ where: { productId: p.id } });
      if (attrs.length) await tx.productAttribute.createMany({ data: attrs.map((a, i) => ({ productId: p.id, name: a.name, value: a.value, sortOrder: i })) });
      return p.id;
    })();
    for (const pid of removedPublicIds) await deleteImage(pid);
    revalidatePath("/", "layout");
    return ok(id ? "Product saved" : "Product created", { id: productId, redirectTo: "/admin/products" });
  } catch (e) {
    const code = (e as { code?: string })?.code;
    if (code === "P2002") {
      const target = String((e as { meta?: { target?: unknown } }).meta?.target ?? "");
      return fail(target.includes("sku") ? "That SKU is already used by another product or option" : "A product with that URL slug already exists", target.includes("sku") ? { sku: "SKU must be unique" } : { slug: "Slug must be unique" });
    }
    console.error("[saveProduct]", e);
    return fail("Could not save the product. Please try again.");
  }
}

export async function deleteProductAction(id: string): Promise<ActionResult> {
  try { await assertAdmin("products"); } catch { return fail("You are not allowed to do that."); }
  try {
    const imgs = await db.productImage.findMany({ where: { productId: id }, select: { publicId: true } });
    await db.product.delete({ where: { id } });
    for (const i of imgs) await deleteImage(i.publicId);
    revalidatePath("/", "layout");
    return ok("Product deleted");
  } catch (e) {
    console.error("[deleteProduct]", e);
    return fail("Could not delete this product.");
  }
}

export async function toggleProductFlagAction(id: string, flag: "isFeatured" | "isNewArrival" | "isActive", value: boolean): Promise<ActionResult> {
  try { await assertAdmin("products"); } catch { return fail("You are not allowed to do that."); }
  if (!["isFeatured", "isNewArrival", "isActive"].includes(flag)) return fail("Invalid flag");
  if (flag === "isActive" && value) {
    const p = await db.product.findUnique({ where: { id }, select: { regularPrice: true } });
    if (!p || Number(p.regularPrice) <= 0) return fail("Set a price above 0 before publishing this product.");
  }
  await db.product.update({ where: { id }, data: { [flag]: value } });
  revalidatePath("/", "layout");
  return ok("Updated");
}
