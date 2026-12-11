import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";
import { PrismaClient } from "./generated-node/client";

/**
 * Cloudflare D1 seed.
 * D1 cannot be reached from Node with Prisma, so this script:
 *   1. builds a throw-away local SQLite file from migrations/*.sql,
 *   2. runs the seed through Prisma into it (fixed ids, so re-running the generated SQL is safe),
 *   3. writes .local/seed.sql made of `INSERT OR IGNORE` statements,
 * which `npm run db:seed` then sends to D1 with `wrangler d1 execute`.
 */
const OUT_DIR = path.resolve(".local");
const BUILD_DB = path.join(OUT_DIR, "seed-build.db");
const OUT_SQL = path.join(OUT_DIR, "seed.sql");
fs.mkdirSync(OUT_DIR, { recursive: true });
for (const f of [BUILD_DB, BUILD_DB + "-wal", BUILD_DB + "-shm", BUILD_DB + "-journal"]) fs.rmSync(f, { force: true });

const raw = new Database(BUILD_DB);
raw.pragma("foreign_keys = ON");
for (const f of fs.readdirSync("migrations").filter((x) => x.endsWith(".sql")).sort()) raw.exec(fs.readFileSync(path.join("migrations", f), "utf8"));
raw.close();
const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: `file:${BUILD_DB}` }) });

async function main() {
  // ---------- Roles ----------
  const roles = [
    { id: "role_super_admin", name: "Super Admin", description: "Full access", permissionsCsv: "*" },
    { id: "role_store_manager", name: "Store Manager", description: "Catalog, orders, customers, reviews, coupons", permissionsCsv: "dashboard,products,categories,orders,customers,reviews,coupons,newsletter" },
    { id: "role_content_editor", name: "Content Editor", description: "Homepage, banners, pages and menus", permissionsCsv: "dashboard,content,products,categories" },
  ];
  for (const r of roles) {
    await db.adminRole.create({ data: { ...r, isSystem: true } });
  }
  const superRole = await db.adminRole.findUniqueOrThrow({ where: { name: "Super Admin" } });

  // ---------- First admin (credentials come from .env, never hardcoded) ----------
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password || password.length < 10) {
    console.warn("! SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD (min 10 chars) not set - skipping admin creation");
  } else {
    // INSERT OR IGNORE: running the seed again never overwrites an existing admin's password.
    await db.user.create({
      data: { id: "usr_seed_admin", name: process.env.SEED_ADMIN_NAME || "Admin", email, passwordHash: await bcrypt.hash(password, 12), type: "STAFF", roleId: superRole.id },
    });
    console.log(`Admin ready: ${email}`);
  }

  // ---------- Categories (structure taken from the Foxy Fabrics brand-asset folders) ----------
  const cats = [
    { slug: "womens-suits", name: "Women's Suits", description: "Embroidered kurta collection for Eid, festive gatherings and special occasions.", sortOrder: 1 },
    { slug: "mens-suits", name: "Men's Suits", description: "Premium gents kurta pajama for Eid, formal gatherings and everyday wear.", sortOrder: 2 },
    { slug: "bedding", name: "Bedding", description: "Premium winter bedsheets in soft, brushed winter-grade fabric.", sortOrder: 3 },
    { slug: "bathrobes", name: "Bathrobes", description: "Plush cotton bathrobes with a classic shawl collar.", sortOrder: 4 },
  ];
  const catId: Record<string, string> = {};
  for (const c of cats) {
    const row = await db.category.create({ data: { ...c, id: `cat_${c.slug}` } });
    catId[c.slug] = row.id;
  }

  // ---------- Products (text from the supplied description documents) ----------
  // Prices are NOT invented: products are created as drafts (inactive, price 0). Set price/stock/photos in /admin/products, then publish.
  const products = [
    {
      slug: "embroidered-kurta", name: "Embroidered Kurta", cat: "womens-suits", featured: true,
      short: "Premium embroidered kurta with intricate geometric and floral embroidery.",
      description: "Discover the perfect blend of tradition and craftsmanship with our premium embroidered kurta collection. Each piece features intricate geometric and floral embroidery, elegantly framed around the neckline and cascading down the front, with finely detailed cuffs that complete the look. Made from premium quality fabric, it offers a soft, comfortable feel and a graceful drape. Ideal for Eid, festive gatherings, and special occasions. Timeless artistry, modern elegance - Foxy Fabrics.",
      colors: [["Ivory Cream (golden embroidery)", "#F1E7D3"], ["Jet Black (white embroidery)", "#111111"], ["Deep Royal Maroon (golden embroidery)", "#6B1E2B"]],
    },
    {
      slug: "gents-kurta-pajama", name: "Gents Kurta Pajama", cat: "mens-suits", featured: true,
      short: "Premium gents kurta pajama in soft, breathable fabric.",
      description: "Step into timeless elegance with our premium gents kurta pajama collection. Crafted from the finest quality fabric, each kurta pajama offers a soft, breathable feel with a flawless drape and refined stitching. Designed for comfort and grace, it is perfect for Eid, formal gatherings, festive occasions and everyday sophistication. Premium quality you can feel, classic style you can trust - Foxy Fabrics.",
      colors: [["Ivory Cream", "#F1E7D3"], ["Jet Black", "#111111"], ["Deep Olive", "#556B2F"]],
    },
    {
      slug: "premium-winter-bedsheet-set", name: "Premium Winter Bedsheet Set", cat: "bedding", featured: true,
      short: "Brushed winter-grade bedsheets, fade-resistant and easy to care for.",
      description: "Wrap yourself in warmth and comfort with our premium winter bedsheet collection. Crafted from soft, brushed winter-grade fabric, each set offers a cozy, luxurious feel with an elegant finish that transforms your bedroom into a winter retreat. Fade-resistant, easy to care for, and designed to keep you comfortably warm through the coldest nights. Complete bedding luxury for your home - Foxy Fabrics.",
      colors: [["Deep Burgundy Wine", "#5A1626"], ["Midnight Navy Blue", "#14213D"], ["Warm Camel Beige", "#C19A6B"]],
    },
    {
      slug: "foxy-signature-bathrobe", name: "FOXY Signature Bathrobe", cat: "bathrobes", featured: true,
      short: "Premium plush cotton bathrobe with shawl collar and waist belt.",
      description: "Premium plush cotton bathrobe with classic shawl collar and matching waist belt. Ultra-soft, highly absorbent and lightweight yet warm - true hotel-luxury comfort. Unisex design, fitted pockets, color-fast fabric that stays soft wash after wash.",
      colors: [["Midnight Black", "#1A1714"], ["Ivory Cream", "#F1E7D3"], ["Royal Maroon", "#6B1E2B"]],
    },
  ];
  for (const p of products) {
    const row = await db.product.create({
      data: {
        id: `prd_${p.slug}`, slug: p.slug, name: p.name, shortDescription: p.short, description: p.description,
        regularPrice: 0, stockQuantity: 0, isActive: false, isFeatured: p.featured, isNewArrival: true,
        tagsCsv: "", categories: { connect: [{ id: catId[p.cat] }] },
      },
    });
    const have = await db.productVariant.count({ where: { productId: row.id } });
    if (!have) {
      await db.productVariant.createMany({
        data: p.colors.map(([name, hex], i) => ({ id: `var_${p.slug}_${i}`, productId: row.id, name, color: name, colorHex: hex, stockQuantity: 0, sortOrder: i })),
      });
    }
  }

  // ---------- Shipping (free delivery all over Pakistan, as in the brand brief; editable in admin) ----------
  if ((await db.shippingZone.count()) === 0) {
    await db.shippingZone.create({
      data: { id: "zone_default", name: "All Pakistan", provincesCsv: "", fee: 0, estimatedDays: "3-5 working days", isDefault: true, sortOrder: 0 },
    });
  }

  // ---------- Homepage sections ----------
  const sections = [
    { key: "hero", type: "HERO" as const, title: null, sortOrder: 1, config: {} },
    { key: "categories", type: "CATEGORIES" as const, title: "Shop by Category", sortOrder: 2, config: { mode: "all", categoryIds: [], limit: 6 } },
    {
      key: "benefits", type: "BENEFITS" as const, title: null, sortOrder: 3,
      config: { items: [
        { icon: "truck", title: "Free Delivery", subtitle: "All Over Pakistan" },
        { icon: "shield", title: "Secure Payments", subtitle: "Safe & trusted checkout" },
        { icon: "headset", title: "Customer Support", subtitle: "We're here to help" },
        { icon: "refresh", title: "Easy Returns", subtitle: "Hassle free" },
      ] },
    },
    { key: "featured", type: "FEATURED_PRODUCTS" as const, title: "Featured Products", subtitle: null, sortOrder: 4, config: { mode: "featured", productIds: [], limit: 8 } },
    { key: "banners", type: "BANNERS" as const, title: null, sortOrder: 5, config: { groups: ["LATEST_COLLECTION", "SPECIAL_DISCOUNT", "BEDDING_COLLECTION", "SEASONAL_OFFER"] } },
    { key: "reviews", type: "REVIEWS" as const, title: "What Our Customers Say", sortOrder: 6, config: { limit: 9 } },
    { key: "newsletter", type: "NEWSLETTER" as const, title: "Subscribe to Our Newsletter", subtitle: "Get latest updates, exclusive offers and more!", sortOrder: 7, config: { buttonText: "Subscribe" } },
  ];
  for (const s of sections) {
    await db.homepageSection.create({ data: { ...s, id: `sec_${s.key}`, subtitle: (s as { subtitle?: string | null }).subtitle ?? null } });
  }

  // ---------- Promotional banners (text only until you upload images) ----------
  if ((await db.banner.count()) === 0) {
    await db.banner.createMany({
      data: [
        { id: "ban_1", group: "LATEST_COLLECTION", heading: "Latest Collection", subheading: "Trendy & Elegant", ctaText: "Explore Now", ctaUrl: "/shop?flag=new", bgColor: "#780D29", sortOrder: 1 },
        { id: "ban_2", group: "SPECIAL_DISCOUNT", heading: "Special Discounts", subheading: "On selected fabrics", ctaText: "Shop Now", ctaUrl: "/shop?flag=sale", bgColor: "#D5A647", sortOrder: 2 },
        { id: "ban_3", group: "BEDDING_COLLECTION", heading: "Perfect Bedding", subheading: "Better Sleep", ctaText: "Shop Bedding", ctaUrl: "/category/bedding", bgColor: "#1F4D3A", sortOrder: 3 },
        { id: "ban_4", group: "SEASONAL_OFFER", heading: "Winter Collection", subheading: "Warm, cozy and elegant", ctaText: "Shop Winter", ctaUrl: "/shop", bgColor: "#57091D", sortOrder: 4, isActive: false },
      ],
    });
  }

  // ---------- Pages ----------
  const pages = [
    { slug: "about-us", title: "About Us", content: "## About Foxy Fabrics\n\nFoxy Fabrics is a Pakistani online store for premium fabrics and home furnishings. Our collection includes festive embroidered kurtas, gents kurta pajama, winter bedsheets and plush cotton bathrobes.\n\nWe focus on quality you can feel: soft, comfortable, long-lasting fabric with finishing that looks as good as it feels.\n\n*Edit this page any time from Admin > Website Pages.*" },
    { slug: "privacy-policy", title: "Privacy Policy", content: "## Privacy Policy\n\nWe collect the information you give us when you create an account, place an order or subscribe to our newsletter (such as your name, email, phone number and delivery address). We use it only to process orders, provide customer support and, if you subscribe, send updates.\n\nWe do not sell your personal information. You can ask us to update or delete your information by contacting us.\n\n*This is a starting template. Please review it and adapt it to your business before launch.*" },
    { slug: "terms-and-conditions", title: "Terms & Conditions", content: "## Terms & Conditions\n\nBy placing an order on this website you agree to provide accurate information and to pay for the items you order. Prices and availability may change without notice. We may cancel an order if an item is unavailable or if we cannot verify your details.\n\n*This is a starting template. Please review it and adapt it to your business before launch.*" },
    { slug: "shipping-policy", title: "Shipping Policy", content: "## Shipping Policy\n\nWe deliver across Pakistan. Delivery charges and estimated delivery times are shown at checkout based on your province. You will receive a tracking reference with your order and can follow its status on the Track Order page.\n\n*This is a starting template. Please review it and adapt it to your business before launch.*" },
    { slug: "returns-refunds", title: "Returns & Refunds", content: "## Returns & Refunds\n\nIf there is a problem with your order, contact us as soon as possible after delivery. Items should be unused and in their original condition. Approved refunds are issued using the original payment method or as agreed with you.\n\n*This is a starting template. Please review it and adapt it to your business before launch.*" },
  ];
  for (const p of pages) await db.page.create({ data: { ...p, id: `pg_${p.slug}` } });

  // ---------- Navigation ----------
  if ((await db.navigationMenu.count()) === 0) {
    const nav: { location: "HEADER" | "FOOTER_QUICK" | "FOOTER_SUPPORT" | "FOOTER_LEGAL"; label: string; url?: string; categoryId?: string }[] = [
      { location: "HEADER", label: "Home", url: "/" },
      { location: "HEADER", label: "Shop", url: "/shop" },
      { location: "HEADER", label: "Women's Suits", categoryId: catId["womens-suits"] },
      { location: "HEADER", label: "Men's Suits", categoryId: catId["mens-suits"] },
      { location: "HEADER", label: "Bedding", categoryId: catId["bedding"] },
      { location: "HEADER", label: "Bathrobes", categoryId: catId["bathrobes"] },
      { location: "HEADER", label: "About Us", url: "/p/about-us" },
      { location: "HEADER", label: "Contact Us", url: "/contact" },
      { location: "FOOTER_QUICK", label: "Home", url: "/" },
      { location: "FOOTER_QUICK", label: "Shop", url: "/shop" },
      { location: "FOOTER_QUICK", label: "About Us", url: "/p/about-us" },
      { location: "FOOTER_QUICK", label: "Contact Us", url: "/contact" },
      { location: "FOOTER_SUPPORT", label: "Track Order", url: "/track-order" },
      { location: "FOOTER_SUPPORT", label: "Returns & Refunds", url: "/p/returns-refunds" },
      { location: "FOOTER_LEGAL", label: "Privacy Policy", url: "/p/privacy-policy" },
      { location: "FOOTER_LEGAL", label: "Terms & Conditions", url: "/p/terms-and-conditions" },
      { location: "FOOTER_LEGAL", label: "Shipping Policy", url: "/p/shipping-policy" },
    ];
    let i = 0;
    for (const n of nav) { await db.navigationMenu.create({ data: { ...n, id: `nav_${i}`, url: n.url ?? null, categoryId: n.categoryId ?? null, sortOrder: i } }); i++; }
  }

  console.log("Seed data built.");
}

function lit(v: unknown): string {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "NULL";
  if (typeof v === "bigint") return v.toString();
  if (typeof v === "boolean") return v ? "1" : "0";
  if (Buffer.isBuffer(v)) return `X'${v.toString("hex")}'`;
  return `'${String(v).replace(/'/g, "''")}'`;
}

function dump() {
  const conn = new Database(BUILD_DB, { readonly: true });
  const tables = (conn.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all() as { name: string }[]).map((t) => t.name);
  // Order tables so parents are inserted before children.
  const deps = new Map<string, string[]>(tables.map((t) => [t, (conn.prepare(`PRAGMA foreign_key_list("${t}")`).all() as { table: string }[]).map((f) => f.table).filter((x) => x !== t)]));
  const ordered: string[] = [];
  const visit = (t: string) => { if (ordered.includes(t)) return; for (const d of deps.get(t) ?? []) visit(d); ordered.push(t); };
  tables.forEach(visit);
  const lines = ["-- Generated by prisma/seed.ts - safe to run more than once (INSERT OR IGNORE).", ""];
  for (const t of ordered) {
    const rows = conn.prepare(`SELECT * FROM "${t}"`).raw().all() as unknown[][];
    if (!rows.length) continue;
    const cols = (conn.prepare(`PRAGMA table_info("${t}")`).all() as { name: string }[]).map((c) => `"${c.name}"`).join(", ");
    for (const r of rows) lines.push(`INSERT OR IGNORE INTO "${t}" (${cols}) VALUES (${r.map(lit).join(", ")});`);
  }
  conn.close();
  fs.writeFileSync(OUT_SQL, lines.join("\n") + "\n");
  console.log(`Wrote ${OUT_SQL}`);
}

main()
  .then(() => db.$disconnect())
  .then(dump)
  .catch(async (e) => { console.error(e); await db.$disconnect(); process.exit(1); });
