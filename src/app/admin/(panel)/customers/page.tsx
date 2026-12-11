import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatPrice, toNum } from "@/lib/money";
import { Badge, Empty, PageHeader, Pager, TableWrap, Td, Th, fmtDate } from "@/components/admin/ui";
import { QuickButton } from "@/components/admin/form";
import { toggleCustomerAction } from "@/actions/admin/customer";
import type { Prisma } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";
const PER = 30;

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin("customers");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.UserWhereInput = { type: "CUSTOMER", ...(sp.q ? { OR: [{ name: { contains: sp.q } }, { email: { contains: sp.q } }, { phone: { contains: sp.q } }] } : {}) };
  const [total, rows] = await Promise.all([db.user.count({ where }), db.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER })]);
  const stats = await db.order.groupBy({ by: ["userId"], where: { userId: { in: rows.map((r) => r.id) }, status: { notIn: ["CANCELLED", "RETURNED"] } }, _count: true, _sum: { total: true } });
  return (
    <>
      <PageHeader title="Customers" subtitle="Registered customers. Guest checkouts appear in Orders." />
      <form className="mb-4 flex gap-2"><input name="q" defaultValue={sp.q} placeholder="Search name, email, phone" aria-label="Search" className="input max-w-xs" /><button className="btn-outline">Search</button></form>
      {rows.length === 0 ? <Empty>No customers found.</Empty> : (
        <TableWrap>
          <thead className="bg-gray-50"><tr><Th>Name</Th><Th>Email</Th><Th>Phone</Th><Th>Orders</Th><Th>Spent</Th><Th>Joined</Th><Th>Status</Th><Th /></tr></thead>
          <tbody className="divide-y divide-gray-100">{rows.map((u) => { const s = stats.find((x) => x.userId === u.id); return (
            <tr key={u.id}><Td className="font-semibold">{u.name}</Td><Td>{u.email}</Td><Td>{u.phone ?? "—"}</Td><Td>{s?._count ?? 0}</Td><Td>{formatPrice(toNum(s?._sum.total))}</Td><Td className="whitespace-nowrap text-gray-500">{fmtDate(u.createdAt)}</Td>
              <Td>{u.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="red">Blocked</Badge>}</Td>
              <Td className="text-right"><QuickButton label={u.isActive ? "Block" : "Unblock"} action={toggleCustomerAction.bind(null, u.id, !u.isActive)} /></Td></tr>
          ); })}</tbody>
        </TableWrap>
      )}
      <Pager base="/admin/customers" page={page} pages={Math.ceil(total / PER)} params={{ q: sp.q }} />
    </>
  );
}
