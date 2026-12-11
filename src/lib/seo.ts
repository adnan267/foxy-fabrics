import type { Metadata } from "next";
import { getSettings, siteUrl } from "@/lib/settings";

export async function buildMetadata(opts: {
  title?: string | null;
  description?: string | null;
  path: string;
  image?: string | null;
  type?: "website" | "article";
  noindex?: boolean;
}): Promise<Metadata> {
  const s = await getSettings();
  const title = opts.title || s.seo.siteTitle;
  const description = opts.description || s.seo.description;
  const url = `${siteUrl()}${opts.path}`;
  const img = opts.image || s.seo.ogImage || undefined;
  return {
    title: opts.title ? { absolute: s.seo.titleTemplate.replace("%s", opts.title) } : { absolute: s.seo.siteTitle },
    description,
    alternates: { canonical: url },
    robots: opts.noindex ? { index: false, follow: false } : undefined,
    openGraph: { title, description, url, siteName: s.store.name, type: opts.type ?? "website", images: img ? [{ url: img }] : undefined, locale: "en_PK" },
    twitter: { card: img ? "summary_large_image" : "summary", title, description, images: img ? [img] : undefined },
  };
}
