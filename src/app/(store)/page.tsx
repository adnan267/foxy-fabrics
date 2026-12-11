import type { Metadata } from "next";
import { db } from "@/lib/db";
import { buildMetadata } from "@/lib/seo";
import { getSettings, siteUrl } from "@/lib/settings";
import { JsonLd } from "@/components/store/json-ld";
import { BannersSection, BenefitsSection, CategoriesSection, FeaturedSection, HeroSection, NewsletterSection, ReviewsSection } from "@/components/store/home-sections";

export const dynamic = "force-dynamic";
export const generateMetadata = (): Promise<Metadata> => buildMetadata({ path: "/" });

export default async function HomePage() {
  const [sections, settings] = await Promise.all([
    db.homepageSection.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    getSettings(),
  ]);
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Organization", name: settings.store.name, url: siteUrl(), logo: `${siteUrl()}${settings.store.logoUrl}` }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: settings.store.name, url: siteUrl(), potentialAction: { "@type": "SearchAction", target: `${siteUrl()}/shop?q={search_term_string}`, "query-input": "required name=search_term_string" } }} />
      {sections.map((s) => {
        switch (s.type) {
          case "HERO": return <HeroSection key={s.id} />;
          case "CATEGORIES": return <CategoriesSection key={s.id} s={s} />;
          case "BENEFITS": return <BenefitsSection key={s.id} s={s} />;
          case "FEATURED_PRODUCTS": return <FeaturedSection key={s.id} s={s} />;
          case "BANNERS": return <BannersSection key={s.id} s={s} />;
          case "REVIEWS": return <ReviewsSection key={s.id} s={s} />;
          case "NEWSLETTER": return <NewsletterSection key={s.id} s={s} />;
          default: return null;
        }
      })}
    </>
  );
}
