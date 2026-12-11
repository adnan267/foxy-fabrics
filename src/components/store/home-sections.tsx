import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Headset, RefreshCw, ShieldCheck, Truck } from "lucide-react";
import { db } from "@/lib/db";
import { getCardsByIds } from "@/lib/queries";
import { productCardArgs, toCard } from "@/lib/serialize";
import { getWishedIds } from "@/lib/wishlist";
import { getSettings } from "@/lib/settings";
import { HeroSlider } from "./hero-slider";
import { ProductGrid } from "./product-card";
import { ReviewsCarousel } from "./reviews-carousel";
import { NewsletterForm } from "./newsletter-form";
import type { Prisma } from "@/generated/prisma/client";

type Section = { id: string; key: string; type: string; title: string | null; subtitle: string | null; config: unknown };
const cfgOf = (s: Section) => (s.config && typeof s.config === "object" ? (s.config as Record<string, unknown>) : {});
const strArr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

function Heading({ title, subtitle, action }: { title: string | null; subtitle?: string | null; action?: React.ReactNode }) {
  if (!title) return null;
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div className="w-full text-center md:text-left">
        <h2 className="text-3xl font-bold md:text-4xl">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export async function HeroSection() {
  const now = new Date();
  const [slides, settings] = await Promise.all([
    db.heroSlide.findMany({
      where: { isActive: true, AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gte: now } }] }] },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
    getSettings(),
  ]);
  if (slides.length) return <HeroSlider slides={slides} />;
  // Fallback until the first slide is created in Admin > Hero Slider.
  return (
    <section className="bg-gradient-to-br from-burgundy-deep via-burgundy to-burgundy-deep text-white">
      <div className="container-page flex min-h-[320px] flex-col justify-center py-14 md:min-h-[420px]">
        <p className="font-[family-name:var(--font-script)] text-4xl text-gold md:text-6xl">Premium Quality</p>
        <h1 className="text-5xl font-bold leading-none md:text-7xl">{settings.store.name}</h1>
        <p className="mt-3 max-w-md text-white/85">{settings.store.description}</p>
        <Link href="/shop" className="btn-primary mt-6 w-fit rounded-full bg-gold px-8 !text-charcoal hover:!bg-white">Shop Now →</Link>
      </div>
    </section>
  );
}

export async function CategoriesSection({ s }: { s: Section }) {
  const c = cfgOf(s);
  const limit = Math.min(Number(c.limit) || 6, 12);
  let cats;
  if (c.mode === "manual" && strArr(c.categoryIds).length) {
    const ids = strArr(c.categoryIds);
    const rows = await db.category.findMany({ where: { id: { in: ids }, isActive: true } });
    cats = ids.map((id) => rows.find((r) => r.id === id)).filter(Boolean) as typeof rows;
  } else {
    cats = await db.category.findMany({ where: { isActive: true, parentId: null }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], take: limit });
  }
  if (!cats.length) return null;
  return (
    <section className="container-page pt-10">
      <Heading title={s.title ?? "Shop by Category"} subtitle={s.subtitle} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-6">
        {cats.map((cat) => (
          <Link key={cat.id} href={`/category/${cat.slug}`} className="group overflow-hidden rounded-xl border border-line bg-cream transition hover:shadow-lg">
            <div className="relative aspect-[4/5] overflow-hidden bg-cream">
              {cat.imageUrl ? <Image src={cat.imageUrl} alt={cat.name} fill sizes="(min-width:1024px) 16vw, 50vw" className="object-cover transition duration-500 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center bg-burgundy/10 font-heading text-6xl text-burgundy/40">{cat.name.charAt(0)}</div>}
            </div>
            <div className="p-3 text-center">
              <h3 className="text-base font-bold leading-tight">{cat.name}</h3>
              {cat.description && <p className="mt-1 line-clamp-2 text-xs text-muted">{cat.description}</p>}
              <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-burgundy">Shop now <ArrowRight size={12} /></span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

const ICONS: Record<string, typeof Truck> = { truck: Truck, shield: ShieldCheck, headset: Headset, refresh: RefreshCw };

export function BenefitsSection({ s }: { s: Section }) {
  const items = (Array.isArray(cfgOf(s).items) ? (cfgOf(s).items as { icon?: string; title?: string; subtitle?: string }[]) : []).filter((i) => i.title);
  if (!items.length) return null;
  return (
    <section className="container-page pt-8">
      <div className="grid grid-cols-2 gap-4 rounded-xl border border-line bg-cream px-4 py-5 lg:grid-cols-4">
        {items.map((it, i) => {
          const Icon = ICONS[it.icon ?? "truck"] ?? Truck;
          return (
            <div key={i} className="flex items-center gap-3 lg:justify-center">
              <Icon size={34} strokeWidth={1.4} className="shrink-0 text-burgundy" />
              <div><p className="text-sm font-bold">{it.title}</p><p className="text-xs text-muted">{it.subtitle}</p></div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export async function FeaturedSection({ s }: { s: Section }) {
  const c = cfgOf(s);
  const limit = Math.min(Number(c.limit) || 8, 24);
  const mode = typeof c.mode === "string" ? c.mode : "featured";
  let cards;
  if (mode === "manual") {
    cards = await getCardsByIds(strArr(c.productIds).slice(0, limit));
  } else {
    const where: Prisma.ProductWhereInput = { isActive: true };
    let orderBy: Prisma.ProductOrderByWithRelationInput[] = [{ createdAt: "desc" }];
    if (mode === "featured") where.isFeatured = true;
    if (mode === "new") where.isNewArrival = true;
    if (mode === "sale") where.salePrice = { not: null };
    if (mode === "bestsellers") orderBy = [{ soldCount: "desc" }, { createdAt: "desc" }];
    cards = (await db.product.findMany({ where, orderBy, take: limit, ...productCardArgs })).map(toCard);
  }
  if (!cards.length) return null;
  const wished = await getWishedIds();
  return (
    <section className="container-page pt-12" id="featured">
      <Heading title={s.title ?? "Featured Products"} subtitle={s.subtitle} action={<Link href="/shop" className="hidden shrink-0 text-sm font-semibold text-burgundy hover:underline md:block">View All Products →</Link>} />
      <ProductGrid products={cards} wishedIds={wished} />
    </section>
  );
}

export async function BannersSection({ s }: { s: Section }) {
  const groups = strArr(cfgOf(s).groups);
  const rows = await db.banner.findMany({ where: { isActive: true, ...(groups.length ? { group: { in: groups as never[] } } : {}) }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], take: 8 });
  if (!rows.length) return null;
  return (
    <section className="container-page pt-12">
      <div className={`grid gap-4 md:grid-cols-2 ${rows.length >= 3 ? "lg:grid-cols-3" : ""} ${rows.length >= 4 ? "xl:grid-cols-4" : ""}`}>
        {rows.map((b) => {
          const light = b.bgColor?.toUpperCase() === "#D5A647";
          const inner = (
            <div className={`relative flex min-h-[170px] overflow-hidden rounded-xl p-6 ${light ? "text-charcoal" : "text-white"}`} style={{ background: b.bgColor || "#780D29" }}>
              {b.imageUrl && <Image src={b.imageUrl} alt="" fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover object-right opacity-90" />}
              {b.imageUrl && <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${b.bgColor || "#780D29"} 35%, transparent 90%)` }} />}
              <div className="relative z-10 flex max-w-[65%] flex-col justify-center">
                <h3 className="text-2xl font-bold leading-tight md:text-3xl">{b.heading}</h3>
                {b.subheading && <p className="mt-1 text-lg opacity-95">{b.subheading}</p>}
                {b.ctaText && <span className={`mt-4 inline-flex w-fit items-center gap-1 rounded-md border px-4 py-2 text-sm font-semibold ${light ? "border-charcoal bg-burgundy text-white" : "border-white/80"}`}>{b.ctaText} <ArrowRight size={14} /></span>}
              </div>
              {b.badgeText && <span className="absolute right-4 top-4 z-10 flex h-16 w-16 items-center justify-center rounded-full bg-burgundy text-center text-xs font-bold leading-tight text-white">{b.badgeText}</span>}
            </div>
          );
          return b.ctaUrl ? <Link key={b.id} href={b.ctaUrl} className="block">{inner}</Link> : <div key={b.id}>{inner}</div>;
        })}
      </div>
    </section>
  );
}

export async function ReviewsSection({ s }: { s: Section }) {
  const limit = Math.min(Number(cfgOf(s).limit) || 9, 20);
  const rows = await db.review.findMany({ where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: limit, include: { product: { select: { name: true } } } });
  if (!rows.length) return null;
  return (
    <section className="container-page pt-12">
      <Heading title={s.title ?? "What Our Customers Say"} subtitle={s.subtitle} />
      <ReviewsCarousel reviews={rows.map((r) => ({ id: r.id, name: r.customerName, photoUrl: r.photoUrl, rating: r.rating, body: r.body, productName: r.product.name, verified: r.verifiedPurchase }))} />
    </section>
  );
}

export function NewsletterSection({ s }: { s: Section }) {
  const btn = typeof cfgOf(s).buttonText === "string" ? (cfgOf(s).buttonText as string) : "Subscribe";
  return (
    <section className="mt-14 bg-burgundy text-white">
      <div className="container-page flex flex-col items-start gap-4 py-8 md:flex-row md:items-center md:justify-between">
        <div><h2 className="text-3xl font-bold">{s.title ?? "Subscribe to Our Newsletter"}</h2>{s.subtitle && <p className="text-sm text-white/85">{s.subtitle}</p>}</div>
        <NewsletterForm buttonText={btn} />
      </div>
    </section>
  );
}
