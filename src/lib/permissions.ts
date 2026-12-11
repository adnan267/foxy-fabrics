export const PERMISSIONS = [
  { key: "dashboard", label: "Dashboard" },
  { key: "products", label: "Products" },
  { key: "categories", label: "Categories" },
  { key: "orders", label: "Orders" },
  { key: "customers", label: "Customers" },
  { key: "reviews", label: "Reviews" },
  { key: "content", label: "Homepage, slider, banners, pages, menus" },
  { key: "coupons", label: "Coupons & discounts" },
  { key: "newsletter", label: "Newsletter subscribers" },
  { key: "settings", label: "Store, WhatsApp, payment, shipping, SEO settings" },
  { key: "users", label: "Admin users & roles" },
] as const;

export type Permission = (typeof PERMISSIONS)[number]["key"];

export function hasPermission(perms: string[] | undefined | null, needed: Permission): boolean {
  if (!perms) return false;
  return perms.includes("*") || perms.includes(needed);
}
