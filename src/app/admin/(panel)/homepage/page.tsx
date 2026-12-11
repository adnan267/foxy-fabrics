import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHeader, Card } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/form";
import { HomepageSectionEditor } from "@/components/admin/homepage-editor";
import { addHomepageSectionAction } from "@/actions/admin/homepage";

export const dynamic = "force-dynamic";

export default async function HomepageBuilderPage() {
  await requireAdmin("content");
  const [sections, products, categories] = await Promise.all([
    db.homepageSection.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    db.product.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
  ]);
  return (
    <>
      <PageHeader title="Homepage Sections" subtitle="Turn sections on or off, rename headings, reorder with the arrows, and choose what each section shows. Changes appear on the live homepage immediately." />
      <div className="space-y-3">
        {sections.map((s, i) => (
          <HomepageSectionEditor key={s.id} id={s.id} type={s.type} title={s.title ?? ""} subtitle={s.subtitle ?? ""} isActive={s.isActive}
            config={(s.config && typeof s.config === "object" && !Array.isArray(s.config) ? s.config : {}) as Record<string, unknown>}
            products={products} categories={categories} first={i === 0} last={i === sections.length - 1} />
        ))}
      </div>
      <Card className="mt-8">
        <h2 className="mb-3 text-base font-bold">Add another section</h2>
        <ActionForm action={addHomepageSectionAction} submitLabel="Add section" resetOnSuccess className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <div><label className="label" htmlFor="ns-type">Type</label><select id="ns-type" name="type" className="input" defaultValue="FEATURED_PRODUCTS"><option value="FEATURED_PRODUCTS">Product grid (e.g. “New Arrivals”)</option><option value="CATEGORIES">Category cards</option><option value="BANNERS">Promotional banners</option><option value="REVIEWS">Customer reviews</option><option value="BENEFITS">Store benefits</option><option value="NEWSLETTER">Newsletter</option></select></div>
          <div><label className="label" htmlFor="ns-title">Heading</label><input id="ns-title" name="title" className="input" placeholder="New Arrivals" /></div>
        </ActionForm>
      </Card>
    </>
  );
}
