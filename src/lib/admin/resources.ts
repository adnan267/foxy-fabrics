import "server-only";
import { db } from "@/lib/db";
import type { Permission } from "@/lib/permissions";
import { PROVINCES } from "@/lib/constants";
import type { FieldSpec, Option } from "./field-types";

export type Resource = {
  key: string;
  label: string;
  singular: string;
  model: string; // prisma delegate name
  permission: Permission;
  orderBy: Record<string, "asc" | "desc">[];
  fields: () => Promise<FieldSpec[]>;
  slugFrom?: string;
  canCreate?: boolean;
  canDelete?: boolean;
  afterSave?: (row: Record<string, unknown>) => Promise<void>;
  afterDelete?: (row: Record<string, unknown>) => Promise<void>;
  description?: string;
};

const opts = (arr: readonly string[], fmt = (s: string) => s): Option[] => arr.map((v) => ({ value: v, label: fmt(v) }));
const title = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

export async function recalcProductRating(productId: string) {
  const agg = await db.review.aggregate({ where: { productId, status: "APPROVED" }, _avg: { rating: true }, _count: true });
  await db.product.update({ where: { id: productId }, data: { ratingAverage: agg._avg.rating ?? 0, reviewCount: agg._count } });
}

async function categoryOptions(): Promise<Option[]> {
  const rows = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  return rows.map((c) => ({ value: c.id, label: c.name }));
}

export const RESOURCES: Record<string, Resource> = {
  categories: {
    key: "categories", label: "Categories", singular: "Category", model: "category", permission: "categories", slugFrom: "name",
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    description: "Product categories and subcategories. They power the shop menu, filters and homepage category cards.",
    fields: async () => [
      { name: "name", label: "Name", type: "text", required: true, list: true },
      { name: "slug", label: "URL slug", type: "text", help: "Leave empty to create from the name.", list: true },
      { name: "parentId", label: "Parent category", type: "select", options: await categoryOptions(), help: "Leave empty for a top-level category." },
      { name: "sortOrder", label: "Display order", type: "number", list: true, help: "Lower numbers appear first." },
      { name: "description", label: "Short description", type: "textarea", rows: 2 },
      { name: "imageUrl", label: "Category image", type: "image" },
      { name: "seoTitle", label: "SEO title", type: "text" },
      { name: "seoDescription", label: "SEO description", type: "textarea", rows: 2 },
      { name: "isActive", label: "Active (visible in store)", type: "boolean", list: true },
    ],
  },
  "hero-slides": {
    key: "hero-slides", label: "Hero Slider", singular: "Slide", model: "heroSlide", permission: "content",
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    description: "Slides for the full-width slider at the top of the homepage. Desktop ~1600×600, mobile ~800×1000.",
    fields: async () => [
      { name: "heading", label: "Heading", type: "text", required: true, list: true },
      { name: "subheading", label: "Subheading (script line above heading)", type: "text" },
      { name: "description", label: "Description", type: "textarea", rows: 2 },
      { name: "desktopImage", label: "Desktop image", type: "image", required: true },
      { name: "mobileImage", label: "Mobile image (optional)", type: "image" },
      { name: "ctaText", label: "Button text", type: "text" },
      { name: "ctaUrl", label: "Button URL", type: "text", placeholder: "/shop" },
      { name: "sortOrder", label: "Display order", type: "number", list: true },
      { name: "startsAt", label: "Show from (Pakistan time)", type: "datetime", help: "Optional scheduling." },
      { name: "endsAt", label: "Show until (Pakistan time)", type: "datetime" },
      { name: "isActive", label: "Active", type: "boolean", list: true },
    ],
  },
  banners: {
    key: "banners", label: "Homepage Banners", singular: "Banner", model: "banner", permission: "content",
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    description: "Promotional banners shown in the homepage banner row (Latest Collection, Special Discounts, Bedding, Seasonal Offers).",
    fields: async () => [
      { name: "group", label: "Banner type", type: "select", required: true, list: true, options: [
        { value: "LATEST_COLLECTION", label: "Latest Collection" }, { value: "SPECIAL_DISCOUNT", label: "Special Discounts" },
        { value: "BEDDING_COLLECTION", label: "Bedding Collection" }, { value: "SEASONAL_OFFER", label: "Seasonal Offers" } ] },
      { name: "heading", label: "Heading", type: "text", required: true, list: true },
      { name: "subheading", label: "Subheading", type: "text" },
      { name: "badgeText", label: "Badge text (e.g. 20% OFF)", type: "text" },
      { name: "ctaText", label: "Button text", type: "text" },
      { name: "ctaUrl", label: "Button URL", type: "text", placeholder: "/category/bedding" },
      { name: "bgColor", label: "Background color", type: "color" },
      { name: "imageUrl", label: "Background / product image (optional)", type: "image" },
      { name: "sortOrder", label: "Display order", type: "number", list: true },
      { name: "isActive", label: "Active", type: "boolean", list: true },
    ],
  },
  coupons: {
    key: "coupons", label: "Coupons & Discounts", singular: "Coupon", model: "coupon", permission: "coupons",
    orderBy: [{ createdAt: "desc" }],
    description: "Discount codes customers can apply in their cart.",
    fields: async () => [
      { name: "code", label: "Code", type: "text", required: true, list: true, help: "Stored in capitals, e.g. WELCOME10." },
      { name: "description", label: "Description", type: "text" },
      { name: "discountType", label: "Discount type", type: "select", required: true, list: true, options: [{ value: "PERCENT", label: "Percentage (%)" }, { value: "FIXED", label: "Fixed amount (Rs.)" }] },
      { name: "discountValue", label: "Discount value", type: "decimal", required: true, list: true },
      { name: "minOrderAmount", label: "Minimum order amount (Rs.)", type: "decimal" },
      { name: "maxDiscount", label: "Maximum discount (Rs., for %)", type: "decimal" },
      { name: "usageLimit", label: "Total usage limit", type: "number", min: 1, help: "Empty = unlimited." },
      { name: "startsAt", label: "Starts (Pakistan time)", type: "datetime" },
      { name: "expiresAt", label: "Expires (Pakistan time)", type: "datetime", list: true },
      { name: "isActive", label: "Active", type: "boolean", list: true },
    ],
  },
  pages: {
    key: "pages", label: "Website Pages", singular: "Page", model: "page", permission: "content", slugFrom: "title",
    orderBy: [{ title: "asc" }],
    description: "Info pages (About, Privacy, Terms, Shipping, Returns…). Content supports Markdown. Public URL: /p/<slug>.",
    fields: async () => [
      { name: "title", label: "Title", type: "text", required: true, list: true },
      { name: "slug", label: "URL slug", type: "text", list: true, help: "Public URL will be /p/<slug>." },
      { name: "content", label: "Content (Markdown)", type: "textarea", rows: 16, required: true },
      { name: "seoTitle", label: "SEO title", type: "text" },
      { name: "seoDescription", label: "SEO description", type: "textarea", rows: 2 },
      { name: "isPublished", label: "Published", type: "boolean", list: true },
    ],
  },
  menus: {
    key: "menus", label: "Navigation Menus", singular: "Menu item", model: "navigationMenu", permission: "content",
    orderBy: [{ location: "asc" }, { sortOrder: "asc" }],
    description: "Header and footer links. Link an item to a category and its subcategories appear automatically as a dropdown.",
    fields: async () => {
      const items = await db.navigationMenu.findMany({ where: { parentId: null }, orderBy: [{ location: "asc" }, { sortOrder: "asc" }] });
      return [
        { name: "label", label: "Label", type: "text", required: true, list: true },
        { name: "location", label: "Location", type: "select", required: true, list: true, options: [
          { value: "HEADER", label: "Header navigation" }, { value: "FOOTER_QUICK", label: "Footer: Quick links" },
          { value: "FOOTER_SUPPORT", label: "Footer: Customer support" }, { value: "FOOTER_LEGAL", label: "Footer: Legal (bottom bar)" } ] },
        { name: "categoryId", label: "Link to category", type: "select", options: await categoryOptions(), help: "If set, the URL below is ignored." },
        { name: "url", label: "Custom URL", type: "text", placeholder: "/shop or https://…", list: true },
        { name: "parentId", label: "Parent item (for dropdowns)", type: "select", options: items.map((m) => ({ value: m.id, label: `${m.label} (${title(m.location)})` })) },
        { name: "sortOrder", label: "Display order", type: "number", list: true },
        { name: "openInNewTab", label: "Open in new tab", type: "boolean" },
        { name: "isActive", label: "Active", type: "boolean", list: true },
      ];
    },
  },
  "shipping-zones": {
    key: "shipping-zones", label: "Shipping Zones", singular: "Shipping zone", model: "shippingZone", permission: "settings",
    orderBy: [{ sortOrder: "asc" }],
    description: "Delivery charges by province. The default zone is used when a province has no matching zone.",
    fields: async () => [
      { name: "name", label: "Zone name", type: "text", required: true, list: true },
      { name: "provincesCsv", label: "Provinces covered", type: "tags", help: `Comma separated. Use: ${PROVINCES.join(", ")}`, full: true },
      { name: "fee", label: "Delivery fee (Rs.)", type: "decimal", required: true, list: true, help: "0 = free delivery." },
      { name: "freeShippingMin", label: "Free delivery above (Rs.)", type: "decimal" },
      { name: "estimatedDays", label: "Estimated delivery time", type: "text", placeholder: "3-5 working days", list: true },
      { name: "sortOrder", label: "Display order", type: "number" },
      { name: "isDefault", label: "Default zone (fallback)", type: "boolean", list: true },
      { name: "isActive", label: "Active", type: "boolean", list: true },
    ],
  },
  subscribers: {
    key: "subscribers", label: "Newsletter Subscribers", singular: "Subscriber", model: "newsletterSubscriber", permission: "newsletter",
    orderBy: [{ subscribedAt: "desc" }],
    fields: async () => [
      { name: "email", label: "Email", type: "email", required: true, list: true },
      { name: "isActive", label: "Subscribed", type: "boolean", list: true },
    ],
  },
  reviews: {
    key: "reviews", label: "Reviews", singular: "Review", model: "review", permission: "reviews", canCreate: false,
    orderBy: [{ createdAt: "desc" }],
    fields: async () => [
      { name: "customerName", label: "Customer name", type: "text", required: true },
      { name: "rating", label: "Rating (1-5)", type: "number", required: true, min: 1 },
      { name: "title", label: "Title", type: "text" },
      { name: "body", label: "Review text", type: "textarea", required: true, rows: 5 },
      { name: "photoUrl", label: "Customer photo (optional)", type: "image" },
      { name: "status", label: "Status", type: "select", required: true, options: opts(["PENDING", "APPROVED", "REJECTED"], title) },
      { name: "verifiedPurchase", label: "Verified purchase", type: "boolean" },
    ],
    afterSave: async (row) => recalcProductRating(String(row.productId)),
    afterDelete: async (row) => recalcProductRating(String(row.productId)),
  },
};
