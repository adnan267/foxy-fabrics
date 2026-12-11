import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { RESOURCES } from "@/lib/admin/resources";
import { toInputDate } from "@/lib/admin/field-types";
import { Badge, Empty, PageHeader, Pager, TableWrap, Td, Th, fmtDate } from "@/components/admin/ui";
import { ConfirmButton, QuickButton } from "@/components/admin/form";
import { deleteResourceAction, toggleActiveAction } from "@/actions/admin/resource";

const PER = 50;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const delegate = (m: string) => (db as any)[m];

export default async function ResourceListPage({ params, searchParams }: { params: Promise<{ resource: string }>; searchParams: Promise<{ page?: string }> }) {
  const { resource } = await params;
  const r = RESOURCES[resource];
  if (!r) notFound();
  await requireAdmin(r.permission);
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const [fields, total] = await Promise.all([r.fields(), delegate(r.model).count()]);
  const rows: Record<string, unknown>[] = await delegate(r.model).findMany({ orderBy: r.orderBy, skip: (page - 1) * PER, take: PER });
  const cols = fields.filter((f) => f.list);
  const toggleField = fields.find((f) => f.name === "isActive" || f.name === "isPublished")?.name as "isActive" | "isPublished" | undefined;

  const cell = (f: (typeof fields)[number], v: unknown) => {
    if (v === null || v === undefined || v === "") return <span className="text-gray-300">—</span>;
    switch (f.type) {
      case "boolean": return <Badge tone={v ? "green" : "gray"}>{v ? "Yes" : "No"}</Badge>;
      case "select": return f.options?.find((o) => o.value === v)?.label ?? String(v);
      case "image": return /* eslint-disable-next-line @next/next/no-img-element */ <img src={String(v)} alt="" className="h-10 w-10 rounded object-cover" />;
      case "datetime": return <span className="whitespace-nowrap">{fmtDate(v as Date)}</span>;
      case "tags": return (v as string[]).join(", ") || "—";
      case "decimal": return Number(String(v)).toLocaleString("en-PK");
      default: return <span className="line-clamp-2 max-w-xs">{String(v)}</span>;
    }
  };
  void toInputDate;

  return (
    <>
      <PageHeader title={r.label} subtitle={r.description} action={r.canCreate === false ? undefined : <Link href={`/admin/${r.key}/new`} className="btn-primary">+ Add {r.singular.toLowerCase()}</Link>} />
      {rows.length === 0 ? <Empty>No {r.label.toLowerCase()} yet.</Empty> : (
        <TableWrap>
          <thead className="bg-gray-50"><tr>{cols.map((c) => <Th key={c.name}>{c.label.replace(/ \(.*\)/, "")}</Th>)}<Th className="text-right">Actions</Th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((row) => (
              <tr key={String(row.id)} className="hover:bg-gray-50">
                {cols.map((c) => <Td key={c.name}>{cell(c, row[c.name])}</Td>)}
                <Td className="text-right">
                  <div className="flex items-center justify-end gap-3">
                    {toggleField && <QuickButton label={row[toggleField] ? "Disable" : "Enable"} action={toggleActiveAction.bind(null, r.key, String(row.id), toggleField, !row[toggleField])} />}
                    <Link href={`/admin/${r.key}/${row.id}`} className="text-sm font-semibold text-burgundy hover:underline">Edit</Link>
                    {r.canDelete !== false && <ConfirmButton action={deleteResourceAction.bind(null, r.key, String(row.id))} />}
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
      <Pager base={`/admin/${r.key}`} page={page} pages={Math.ceil(total / PER)} />
      {r.key === "subscribers" && <p className="mt-4 text-sm"><a href="/admin/subscribers/export" className="font-semibold text-burgundy underline">Download CSV of active subscribers</a></p>}
    </>
  );
}
