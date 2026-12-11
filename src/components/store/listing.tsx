import Link from "next/link";
import { ProductGrid } from "./product-card";
import type { ProductCardData } from "@/lib/serialize";

export type ListingParams = { q?: string; min?: string; max?: string; sort?: string; page?: string; flag?: string; category?: string };

const SORTS = [
  ["newest", "Newest"], ["popular", "Best selling"], ["rating", "Top rated"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"],
] as const;

function href(base: string, params: Record<string, string | undefined>, over: Record<string, string | undefined>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...params, ...over })) if (v) sp.set(k, v);
  const s = sp.toString();
  return s ? `${base}?${s}` : base;
}

export function Listing({ basePath, params, result, wishedIds, hiddenCategory }: {
  basePath: string; params: ListingParams; wishedIds: string[]; hiddenCategory?: boolean;
  result: { total: number; page: number; pages: number; items: ProductCardData[] };
}) {
  const keep = { q: params.q, min: params.min, max: params.max, sort: params.sort, flag: params.flag, category: params.category };
  return (
    <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
      <form action={basePath} className="h-fit space-y-4 rounded-xl border border-line bg-cream p-4">
        <h2 className="text-xl font-bold">Filters</h2>
        <div><label htmlFor="f-q" className="label">Search</label><input id="f-q" name="q" defaultValue={params.q} className="input" placeholder="Search products" /></div>
        <div className="grid grid-cols-2 gap-2">
          <div><label htmlFor="f-min" className="label">Min price</label><input id="f-min" name="min" type="number" min={0} defaultValue={params.min} className="input" placeholder="0" /></div>
          <div><label htmlFor="f-max" className="label">Max price</label><input id="f-max" name="max" type="number" min={0} defaultValue={params.max} className="input" placeholder="Any" /></div>
        </div>
        <div><label htmlFor="f-flag" className="label">Show</label>
          <select id="f-flag" name="flag" defaultValue={params.flag ?? ""} className="input"><option value="">All products</option><option value="new">New arrivals</option><option value="featured">Featured</option><option value="sale">On sale</option></select>
        </div>
        <div><label htmlFor="f-sort" className="label">Sort by</label>
          <select id="f-sort" name="sort" defaultValue={params.sort ?? "newest"} className="input">{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </div>
        {!hiddenCategory && params.category && <input type="hidden" name="category" value={params.category} />}
        <button className="btn-primary w-full">Apply filters</button>
        <Link href={basePath} className="block text-center text-sm text-burgundy underline">Clear all</Link>
      </form>
      <div>
        <p className="mb-4 text-sm text-muted" aria-live="polite">{result.total} product{result.total === 1 ? "" : "s"} found</p>
        {result.items.length ? (
          <ProductGrid products={result.items} wishedIds={wishedIds} />
        ) : (
          <div className="rounded-xl border border-dashed border-line p-12 text-center">
            <p className="text-lg font-semibold">No products match your filters</p>
            <p className="mt-1 text-sm text-muted">Try removing a filter or searching for something else.</p>
            <Link href={basePath} className="btn-primary mt-5">View all products</Link>
          </div>
        )}
        {result.pages > 1 && (
          <nav aria-label="Pagination" className="mt-8 flex flex-wrap items-center justify-center gap-2">
            {result.page > 1 && <Link href={href(basePath, keep, { page: String(result.page - 1) })} className="btn-outline !min-h-10 !px-4">← Prev</Link>}
            {Array.from({ length: result.pages }, (_, i) => i + 1).slice(Math.max(0, result.page - 4), result.page + 3).map((n) => (
              <Link key={n} href={href(basePath, keep, { page: String(n) })} aria-current={n === result.page ? "page" : undefined} className={`flex h-10 w-10 items-center justify-center rounded-md border text-sm font-medium ${n === result.page ? "border-burgundy bg-burgundy text-white" : "border-line hover:border-burgundy"}`}>{n}</Link>
            ))}
            {result.page < result.pages && <Link href={href(basePath, keep, { page: String(result.page + 1) })} className="btn-outline !min-h-10 !px-4">Next →</Link>}
          </nav>
        )}
      </div>
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { name: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-5 text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {it.href ? <Link href={it.href} className="hover:text-burgundy">{it.name}</Link> : <span className="text-charcoal" aria-current="page">{it.name}</span>}
            {i < items.length - 1 && <span aria-hidden>/</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
