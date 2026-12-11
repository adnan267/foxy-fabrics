import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { hasPermission, type Permission } from "@/lib/permissions";
import { AdminNav, type NavGroup } from "@/components/admin/admin-nav";
import { LogoutButton } from "@/components/store/auth-forms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin | Foxy Fabrics", robots: { index: false, follow: false } };

const GROUPS: { title: string; items: { href: string; label: string; perm: Permission }[] }[] = [
  { title: "Overview", items: [{ href: "/admin", label: "Dashboard", perm: "dashboard" }] },
  { title: "Catalog", items: [
    { href: "/admin/products", label: "Products", perm: "products" },
    { href: "/admin/featured", label: "Featured Products", perm: "products" },
    { href: "/admin/categories", label: "Categories", perm: "categories" },
  ] },
  { title: "Sales", items: [
    { href: "/admin/orders", label: "Orders", perm: "orders" },
    { href: "/admin/customers", label: "Customers", perm: "customers" },
    { href: "/admin/reviews", label: "Reviews", perm: "reviews" },
    { href: "/admin/coupons", label: "Coupons & Discounts", perm: "coupons" },
    { href: "/admin/subscribers", label: "Newsletter Subscribers", perm: "newsletter" },
  ] },
  { title: "Website", items: [
    { href: "/admin/homepage", label: "Homepage Sections", perm: "content" },
    { href: "/admin/hero-slides", label: "Hero Slider", perm: "content" },
    { href: "/admin/banners", label: "Homepage Banners", perm: "content" },
    { href: "/admin/pages", label: "Website Pages", perm: "content" },
    { href: "/admin/menus", label: "Navigation Menus", perm: "content" },
  ] },
  { title: "Settings", items: [
    { href: "/admin/settings/store", label: "Store Settings", perm: "settings" },
    { href: "/admin/settings/whatsapp", label: "WhatsApp Settings", perm: "settings" },
    { href: "/admin/settings/payment", label: "Payment Settings", perm: "settings" },
    { href: "/admin/settings/shipping", label: "Shipping Settings", perm: "settings" },
    { href: "/admin/shipping-zones", label: "Shipping Zones", perm: "settings" },
    { href: "/admin/settings/seo", label: "SEO Settings", perm: "settings" },
    { href: "/admin/users", label: "Admin Users & Roles", perm: "users" },
  ] },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { user, permissions } = await requireAdmin();
  const groups: NavGroup[] = GROUPS.map((g) => ({ title: g.title, items: g.items.filter((i) => hasPermission(permissions, i.perm)).map(({ href, label }) => ({ href, label })) })).filter((g) => g.items.length);
  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
      <AdminNav groups={groups} userName={user.name} logout={<LogoutButton className="text-gray-500 hover:text-red-700" />} />
      <main className="lg:pl-64"><div className="mx-auto max-w-7xl p-4 md:p-8">{children}</div></main>
    </div>
  );
}
