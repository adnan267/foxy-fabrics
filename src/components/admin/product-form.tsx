"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { ActionForm, ConfirmButton, Field, uploadImage } from "./form";
import { deleteProductAction, saveProductAction } from "@/actions/admin/product";
import type { FieldSpec } from "@/lib/admin/field-types";

type Img = { url: string; publicId?: string | null; alt?: string | null };
type Variant = { id?: string | null; name: string; size: string; color: string; colorHex: string; price: string; salePrice: string; stockQuantity: string; sku: string; isActive: boolean };
type Attr = { name: string; value: string };
export type ProductFormValues = {
  name?: string; slug?: string; sku?: string | null; shortDescription?: string | null; description?: string | null;
  regularPrice?: string; salePrice?: string | null; stockQuantity?: number; stockStatus?: string;
  isActive?: boolean; isFeatured?: boolean; isNewArrival?: boolean; tags?: string[]; seoTitle?: string | null; seoDescription?: string | null;
  categoryIds?: string[]; images?: Img[]; variants?: Variant[]; attributes?: Attr[];
};

const S = (name: string, label: string, type: FieldSpec["type"], extra: Partial<FieldSpec> = {}): FieldSpec => ({ name, label, type, ...extra });
const Section = ({ title, children, hint }: { title: string; children: React.ReactNode; hint?: string }) => (
  <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"><div><h2 className="text-base font-bold">{title}</h2>{hint && <p className="text-xs text-gray-500">{hint}</p>}</div>{children}</section>
);

function ImagesManager({ initial }: { initial: Img[] }) {
  const [imgs, setImgs] = useState<Img[]>(initial);
  const [busy, setBusy] = useState(false);
  const move = (i: number, d: number) => setImgs((a) => { const b = [...a]; const j = i + d; if (j < 0 || j >= b.length) return a; [b[i], b[j]] = [b[j], b[i]]; return b; });
  return (
    <div>
      <input type="hidden" name="images" value={JSON.stringify(imgs)} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {imgs.map((im, i) => (
          <div key={im.url} className="space-y-1 rounded-lg border border-gray-200 p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={im.url} alt="" className="aspect-square w-full rounded object-cover" />
            <input value={im.alt ?? ""} onChange={(e) => setImgs((a) => a.map((x, k) => (k === i ? { ...x, alt: e.target.value } : x)))} placeholder="Alt text" aria-label="Image alt text" className="input !min-h-8 !text-xs" />
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-gray-400">{i === 0 ? "Main image" : `#${i + 1}`}</span>
              <span className="flex gap-1">
                <button type="button" aria-label="Move earlier" onClick={() => move(i, -1)} className="p-1 text-gray-500 hover:text-burgundy"><ArrowUp size={14} /></button>
                <button type="button" aria-label="Move later" onClick={() => move(i, 1)} className="p-1 text-gray-500 hover:text-burgundy"><ArrowDown size={14} /></button>
                <button type="button" aria-label="Remove image" onClick={() => setImgs((a) => a.filter((_, k) => k !== i))} className="p-1 text-red-600"><Trash2 size={14} /></button>
              </span>
            </div>
          </div>
        ))}
        <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-gray-300 text-xs text-gray-500 hover:border-burgundy hover:text-burgundy">
          <Upload size={20} />{busy ? "Uploading…" : "Upload images"}
          <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={busy} onChange={async (e) => {
            const files = Array.from(e.target.files ?? []); e.target.value = "";
            if (!files.length) return;
            setBusy(true);
            for (const f of files) {
              try { const r = await uploadImage(f); setImgs((a) => [...a, { url: r.url, publicId: r.publicId, alt: "" }]); } catch (err) { toast.error(`${f.name}: ${(err as Error).message}`); }
            }
            setBusy(false);
          }} />
        </label>
      </div>
    </div>
  );
}

function VariantsEditor({ initial }: { initial: Variant[] }) {
  const [rows, setRows] = useState<Variant[]>(initial);
  const set = (i: number, patch: Partial<Variant>) => setRows((a) => a.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  return (
    <div className="space-y-3">
      <input type="hidden" name="variants" value={JSON.stringify(rows)} />
      {rows.length === 0 && <p className="text-sm text-gray-500">No options. The product uses its own price and stock above.</p>}
      {rows.map((r, i) => (
        <div key={i} className="grid gap-2 rounded-lg border border-gray-200 p-3 sm:grid-cols-6">
          <input className="input sm:col-span-2" placeholder="Option name (e.g. Large / Black)" aria-label="Option name" value={r.name} onChange={(e) => set(i, { name: e.target.value })} />
          <input className="input" placeholder="Size" aria-label="Size" value={r.size} onChange={(e) => set(i, { size: e.target.value })} />
          <input className="input" placeholder="Color" aria-label="Color" value={r.color} onChange={(e) => set(i, { color: e.target.value })} />
          <div className="flex gap-1"><input type="color" aria-label="Color swatch" value={r.colorHex || "#000000"} onChange={(e) => set(i, { colorHex: e.target.value })} className="h-11 w-12 rounded border border-gray-300" /><input className="input" placeholder="#hex" aria-label="Color hex" value={r.colorHex} onChange={(e) => set(i, { colorHex: e.target.value })} /></div>
          <input className="input" type="number" min={0} placeholder="Stock" aria-label="Stock" value={r.stockQuantity} onChange={(e) => set(i, { stockQuantity: e.target.value })} />
          <input className="input" type="number" min={0} step="0.01" placeholder="Price (blank = product price)" aria-label="Option price" value={r.price} onChange={(e) => set(i, { price: e.target.value })} />
          <input className="input" type="number" min={0} step="0.01" placeholder="Sale price" aria-label="Option sale price" value={r.salePrice} onChange={(e) => set(i, { salePrice: e.target.value })} />
          <input className="input" placeholder="SKU" aria-label="Option SKU" value={r.sku} onChange={(e) => set(i, { sku: e.target.value })} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={r.isActive} onChange={(e) => set(i, { isActive: e.target.checked })} className="accent-[#780d29]" /> Active</label>
          <button type="button" onClick={() => setRows((a) => a.filter((_, k) => k !== i))} className="flex items-center justify-end gap-1 text-sm text-red-700"><Trash2 size={14} /> Remove</button>
        </div>
      ))}
      <button type="button" onClick={() => setRows((a) => [...a, { name: "", size: "", color: "", colorHex: "", price: "", salePrice: "", stockQuantity: "0", sku: "", isActive: true }])} className="btn-outline !min-h-10 text-xs"><Plus size={14} /> Add option</button>
    </div>
  );
}

function AttributesEditor({ initial }: { initial: Attr[] }) {
  const [rows, setRows] = useState<Attr[]>(initial);
  return (
    <div className="space-y-2">
      <input type="hidden" name="attributes" value={JSON.stringify(rows.filter((r) => r.name.trim() && r.value.trim()))} />
      {rows.map((r, i) => (
        <div key={i} className="flex gap-2">
          <input className="input" placeholder="e.g. Fabric" aria-label="Specification name" value={r.name} onChange={(e) => setRows((a) => a.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
          <input className="input" placeholder="e.g. Cotton" aria-label="Specification value" value={r.value} onChange={(e) => setRows((a) => a.map((x, k) => (k === i ? { ...x, value: e.target.value } : x)))} />
          <button type="button" aria-label="Remove specification" onClick={() => setRows((a) => a.filter((_, k) => k !== i))} className="px-2 text-red-700"><Trash2 size={16} /></button>
        </div>
      ))}
      <button type="button" onClick={() => setRows((a) => [...a, { name: "", value: "" }])} className="btn-outline !min-h-10 text-xs"><Plus size={14} /> Add specification</button>
    </div>
  );
}

export function ProductForm({ id, values, categories }: { id: string | null; values: ProductFormValues; categories: { value: string; label: string }[] }) {
  const v = values;
  return (
    <ActionForm action={saveProductAction.bind(null, id)} submitLabel={id ? "Save product" : "Create product"} className="space-y-6"
      footer={<><Link href="/admin/products" className="btn-outline">Cancel</Link>{id && <span className="ml-auto"><ConfirmButton action={deleteProductAction.bind(null, id)} redirectTo="/admin/products" label="Delete product" confirm="Delete this product permanently? Past orders keep their item details." /></span>}</>}>
      <Section title="Basic information">
        <div className="grid gap-4 md:grid-cols-2">
          <Field spec={S("name", "Product name", "text", { required: true, full: true })} value={v.name} />
          <Field spec={S("slug", "URL slug", "text", { help: "Leave empty to create from the name." })} value={v.slug} />
          <Field spec={S("sku", "SKU", "text")} value={v.sku} />
          <Field spec={S("shortDescription", "Short description", "textarea", { rows: 2 })} value={v.shortDescription} />
          <Field spec={S("description", "Full description", "textarea", { rows: 8 })} value={v.description} />
          <Field spec={S("tags", "Tags", "tags", { help: "Comma separated. Used in search." })} value={v.tags} />
        </div>
        <fieldset><legend className="label">Categories</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">{categories.map((c) => <label key={c.value} className="flex items-center gap-2 text-sm"><input type="checkbox" name="categoryIds" value={c.value} defaultChecked={v.categoryIds?.includes(c.value)} className="accent-[#780d29]" />{c.label}</label>)}{categories.length === 0 && <span className="text-sm text-gray-500">Create a category first.</span>}</div>
        </fieldset>
      </Section>
      <Section title="Pricing & stock" hint="Prices are in Pakistani Rupees. A product needs a price above 0 before it can be published.">
        <div className="grid gap-4 md:grid-cols-2">
          <Field spec={S("regularPrice", "Regular price (Rs.)", "decimal", { required: true })} value={v.regularPrice} />
          <Field spec={S("salePrice", "Sale price (Rs.)", "decimal", { help: "Optional. Must be lower than the regular price." })} value={v.salePrice} />
          <Field spec={S("stockQuantity", "Stock quantity", "number", { min: 0, help: "Ignored when size/color options below have their own stock." })} value={v.stockQuantity ?? 0} />
          <Field spec={S("stockStatus", "Stock status", "select", { required: true, options: [{ value: "IN_STOCK", label: "In stock" }, { value: "OUT_OF_STOCK", label: "Out of stock" }, { value: "ON_BACKORDER", label: "Available on backorder" }] })} value={v.stockStatus ?? "IN_STOCK"} />
        </div>
      </Section>
      <Section title="Images" hint="The first image is the main image. Drag order with the arrows."><ImagesManager initial={v.images ?? []} /></Section>
      <Section title="Sizes, colors & variants" hint="Each option can have its own price and stock. Leave empty for a simple product."><VariantsEditor initial={v.variants ?? []} /></Section>
      <Section title="Specifications"><AttributesEditor initial={v.attributes ?? []} /></Section>
      <Section title="Visibility & SEO">
        <div className="grid gap-4 md:grid-cols-2">
          <Field spec={S("isActive", "Published (visible in store)", "boolean")} value={v.isActive} />
          <Field spec={S("isFeatured", "Featured product", "boolean")} value={v.isFeatured} />
          <Field spec={S("isNewArrival", "New arrival", "boolean")} value={v.isNewArrival} />
          <span />
          <Field spec={S("seoTitle", "SEO title", "text")} value={v.seoTitle} />
          <Field spec={S("seoDescription", "SEO description", "textarea", { rows: 2 })} value={v.seoDescription} />
        </div>
      </Section>
    </ActionForm>
  );
}
