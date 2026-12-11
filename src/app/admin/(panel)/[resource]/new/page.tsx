import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { RESOURCES } from "@/lib/admin/resources";
import { Card, PageHeader } from "@/components/admin/ui";
import { ResourceForm } from "@/components/admin/resource-form";

const DEFAULTS: Record<string, Record<string, unknown>> = {
  categories: { isActive: true, sortOrder: 0 }, "hero-slides": { isActive: true, sortOrder: 0 }, banners: { isActive: true, sortOrder: 0, bgColor: "#780D29" },
  coupons: { isActive: true, discountType: "PERCENT" }, pages: { isPublished: true }, menus: { isActive: true, location: "HEADER", sortOrder: 0 },
  "shipping-zones": { isActive: true, sortOrder: 0 }, subscribers: { isActive: true },
};

export default async function NewResourcePage({ params }: { params: Promise<{ resource: string }> }) {
  const { resource } = await params;
  const r = RESOURCES[resource];
  if (!r || r.canCreate === false) notFound();
  await requireAdmin(r.permission);
  return (
    <>
      <PageHeader title={`New ${r.singular.toLowerCase()}`} />
      <Card><ResourceForm resourceKey={r.key} id={null} fields={await r.fields()} values={DEFAULTS[r.key] ?? {}} /></Card>
    </>
  );
}
