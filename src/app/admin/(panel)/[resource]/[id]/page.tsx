import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { RESOURCES } from "@/lib/admin/resources";
import { toInputDate } from "@/lib/admin/field-types";
import { Card, PageHeader } from "@/components/admin/ui";
import { ResourceForm } from "@/components/admin/resource-form";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const delegate = (m: string) => (db as any)[m];

export default async function EditResourcePage({ params }: { params: Promise<{ resource: string; id: string }> }) {
  const { resource, id } = await params;
  const r = RESOURCES[resource];
  if (!r) notFound();
  await requireAdmin(r.permission);
  const row = await delegate(r.model).findUnique({ where: { id } });
  if (!row) notFound();
  const fields = await r.fields();
  const values: Record<string, unknown> = {};
  for (const f of fields) {
    const v = row[f.name];
    values[f.name] = f.type === "datetime" ? toInputDate(v) : f.type === "decimal" && v != null ? String(v) : v;
  }
  return (
    <>
      <PageHeader title={`Edit ${r.singular.toLowerCase()}`} />
      <Card><ResourceForm resourceKey={r.key} id={id} fields={fields} values={values} /></Card>
    </>
  );
}
