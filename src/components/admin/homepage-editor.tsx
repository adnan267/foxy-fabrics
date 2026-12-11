"use client";
import { useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { ActionForm, ConfirmButton, QuickButton } from "./form";
import { deleteHomepageSectionAction, moveHomepageSectionAction, saveHomepageSectionAction } from "@/actions/admin/homepage";

type Opt = { id: string; name: string };
type Props = {
  id: string; type: string; title: string; subtitle: string; isActive: boolean; config: Record<string, unknown>;
  products: Opt[]; categories: Opt[]; first: boolean; last: boolean;
};

const LABEL: Record<string, string> = { HERO: "Hero slider", CATEGORIES: "Shop by category", BENEFITS: "Store benefits", FEATURED_PRODUCTS: "Product grid", BANNERS: "Promotional banners", REVIEWS: "Customer reviews", NEWSLETTER: "Newsletter" };
const arr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

export function HomepageSectionEditor(p: Props) {
  const [mode, setMode] = useState(String(p.config.mode ?? (p.type === "CATEGORIES" ? "all" : "featured")));
  const [filter, setFilter] = useState("");
  const items = Array.isArray(p.config.items) ? (p.config.items as { icon?: string; title?: string; subtitle?: string }[]) : [];
  const rows = Array.from({ length: 6 }, (_, i) => items[i] ?? { icon: "truck", title: "", subtitle: "" });
  const sel = new Set(arr(p.type === "CATEGORIES" ? p.config.categoryIds : p.config.productIds));
  const pool = p.type === "CATEGORIES" ? p.categories : p.products;

  return (
    <details className="rounded-xl border border-gray-200 bg-white shadow-sm" open={false}>
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <span className={`h-2.5 w-2.5 rounded-full ${p.isActive ? "bg-emerald-500" : "bg-gray-300"}`} aria-hidden />
          <div><p className="font-semibold">{p.title || LABEL[p.type]}</p><p className="text-xs text-gray-500">{LABEL[p.type]} · {p.isActive ? "Visible" : "Hidden"}</p></div>
        </div>
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <span className={p.first ? "pointer-events-none opacity-30" : ""}><QuickButton label="↑" action={moveHomepageSectionAction.bind(null, p.id, -1)} className="rounded border border-gray-300 px-2 py-1 text-sm" /></span>
          <span className={p.last ? "pointer-events-none opacity-30" : ""}><QuickButton label="↓" action={moveHomepageSectionAction.bind(null, p.id, 1)} className="rounded border border-gray-300 px-2 py-1 text-sm" /></span>
          <span className="text-sm font-semibold text-burgundy">Edit</span>
        </div>
      </summary>
      <div className="border-t border-gray-100 p-4">
        <ActionForm action={saveHomepageSectionAction.bind(null, p.id)} stay submitLabel="Save section"
          footer={<span className="ml-auto"><ConfirmButton action={deleteHomepageSectionAction.bind(null, p.id)} label="Delete section" confirm="Delete this homepage section?" /></span>}>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="isActive" defaultChecked={p.isActive} className="h-4 w-4 accent-[#780d29]" /> Show this section on the homepage</label>
          {p.type !== "HERO" && p.type !== "BANNERS" && p.type !== "BENEFITS" && (
            <div className="grid gap-4 md:grid-cols-2">
              <div><label className="label">Heading</label><input name="title" defaultValue={p.title} className="input" /></div>
              <div><label className="label">Sub-heading</label><input name="subtitle" defaultValue={p.subtitle} className="input" /></div>
            </div>
          )}
          {(p.type === "HERO" || p.type === "BANNERS" || p.type === "BENEFITS") && (<><input type="hidden" name="title" value={p.title} /><input type="hidden" name="subtitle" value={p.subtitle} /></>)}

          {p.type === "HERO" && <p className="rounded-lg bg-cream p-3 text-sm">Slides (images, headings, buttons, order and schedule) are managed in <b>Hero Slider</b>. Until you add a slide, a simple branded banner is shown.</p>}

          {(p.type === "FEATURED_PRODUCTS" || p.type === "CATEGORIES") && (
            <div className="space-y-3">
              <div className="grid gap-4 md:grid-cols-2">
                <div><label className="label">{p.type === "CATEGORIES" ? "Categories to show" : "Products to show"}</label>
                  <select name="mode" value={mode} onChange={(e) => setMode(e.target.value)} className="input">
                    {p.type === "CATEGORIES" ? (<><option value="all">All top-level categories</option><option value="manual">Choose categories manually</option></>) : (<><option value="featured">Products marked “Featured”</option><option value="new">New arrivals</option><option value="bestsellers">Best sellers</option><option value="sale">On sale</option><option value="manual">Choose products manually</option></>)}
                  </select></div>
                <div><label className="label">Maximum to show</label><input type="number" name="limit" min={1} max={p.type === "CATEGORIES" ? 12 : 24} defaultValue={Number(p.config.limit) || (p.type === "CATEGORIES" ? 6 : 8)} className="input" /></div>
              </div>
              <div className={mode === "manual" ? "" : "hidden"}>
                <input type="search" placeholder="Filter list…" aria-label="Filter list" value={filter} onChange={(e) => setFilter(e.target.value)} className="input mb-2 max-w-xs" />
                <div className="max-h-56 overflow-y-auto rounded-lg border border-gray-200 p-2">
                  {pool.map((o) => (
                    <label key={o.id} className={`flex items-center gap-2 px-2 py-1.5 text-sm ${o.name.toLowerCase().includes(filter.toLowerCase()) ? "" : "hidden"}`}>
                      <input type="checkbox" disabled={mode !== "manual"} name={p.type === "CATEGORIES" ? "categoryIds" : "productIds"} value={o.id} defaultChecked={sel.has(o.id)} className="accent-[#780d29]" />{o.name}
                    </label>
                  ))}
                  {pool.length === 0 && <p className="p-2 text-sm text-gray-500">Nothing to choose from yet.</p>}
                </div>
              </div>
            </div>
          )}

          {p.type === "BENEFITS" && (
            <div className="space-y-2"><p className="text-sm text-gray-500">Leave a title empty to hide that card.</p>
              {rows.map((r, i) => (
                <div key={i} className="grid gap-2 sm:grid-cols-[120px_1fr_1fr]">
                  <select name={`b_icon_${i}`} defaultValue={r.icon ?? "truck"} aria-label="Icon" className="input"><option value="truck">Delivery</option><option value="shield">Security</option><option value="headset">Support</option><option value="refresh">Returns</option></select>
                  <input name={`b_title_${i}`} defaultValue={r.title ?? ""} placeholder="Title" aria-label="Title" className="input" />
                  <input name={`b_sub_${i}`} defaultValue={r.subtitle ?? ""} placeholder="Short text" aria-label="Short text" className="input" />
                </div>
              ))}
            </div>
          )}

          {p.type === "BANNERS" && (
            <fieldset><legend className="label">Banner types to show (edit the banners themselves in “Homepage Banners”)</legend>
              <div className="flex flex-wrap gap-4">{[["LATEST_COLLECTION", "Latest Collection"], ["SPECIAL_DISCOUNT", "Special Discounts"], ["BEDDING_COLLECTION", "Bedding Collection"], ["SEASONAL_OFFER", "Seasonal Offers"]].map(([v, l]) => (
                <label key={v} className="flex items-center gap-2 text-sm"><input type="checkbox" name="groups" value={v} defaultChecked={arr(p.config.groups).includes(v)} className="accent-[#780d29]" />{l}</label>))}</div></fieldset>
          )}
          {p.type === "REVIEWS" && <div className="max-w-xs"><label className="label">Number of reviews to show</label><input type="number" name="limit" min={1} max={20} defaultValue={Number(p.config.limit) || 9} className="input" /><p className="mt-1 text-xs text-gray-500">Only approved reviews are shown. The section hides itself when there are none.</p></div>}
          {p.type === "NEWSLETTER" && <div className="max-w-xs"><label className="label">Button text</label><input name="buttonText" defaultValue={String(p.config.buttonText ?? "Subscribe")} className="input" /></div>}
        </ActionForm>
      </div>
    </details>
  );
}
