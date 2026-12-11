import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { ORDER_STATUSES, PAYMENT_STATUSES, STATUS_LABEL, PAYMENT_METHOD_LABEL } from "@/lib/constants";
import { formatPrice } from "@/lib/money";
import { Badge, Empty, PageHeader, Pager, TableWrap, Td, Th, fmtDate, statusTone } from "@/components/admin/ui";
import type { Prisma } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";
const PER = 30;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; payment?: string; page?: string }> }) {
  await requireAdmin("orders");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.OrderWhereInput = {};
  if (sp.status && (ORDER_STATUSES as readonly string[]).includes(sp.status)) where.status = sp.status as never;
  if (sp.payment && (PAYMENT_STATUSES as readonly string[]).includes(sp.payment)) where.paymentStatus = sp.payment as never;
  if (sp.q) where.OR = [{ orderNumber: { contains: sp.q.trim() } }, { customerName: { contains: sp.q.trim() } }, { phone: { contains: sp.q.trim() } }, { email: { contains: sp.q.trim() } }];
  const [total, rows] = await Promise.all([db.order.count({ where }), db.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER, include: { _count: { select: { items: true } } } })]);
  return (
    <>
      <PageHeader title="Orders" />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Order no, name, phone, email" aria-label="Search orders" className="input max-w-xs" />
        <select name="status" defaultValue={sp.status ?? ""} aria-label="Order status" className="input max-w-[11rem]"><option value="">All statuses</option>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL(s)}</option>)}</select>
        <select name="payment" defaultValue={sp.payment ?? ""} aria-label="Payment status" className="input max-w-[13rem]"><option value="">All payments</option>{PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL(s)}</option>)}</select>
        <button className="btn-outline">Filter</button>
      </form>
      {rows.length === 0 ? <Empty>No orders found.</Empty> : (
        <TableWrap>
          <thead className="bg-gray-50"><tr><Th>Order</Th><Th>Customer</Th><Th>Date</Th><Th>Items</Th><Th>Payment</Th><Th>Status</Th><Th className="text-right">Total</Th></tr></thead>
          <tbody className="divide-y divide-gray-100">{rows.map((o) => (
            <tr key={o.id} className="hover:bg-gray-50">
              <Td><Link href={`/admin/orders/${o.id}`} className="font-mono font-semibold text-burgundy hover:underline">{o.orderNumber}</Link></Td>
              <Td>{o.customerName}<p className="text-xs text-gray-400">{o.phone}</p></Td>
              <Td className="whitespace-nowrap text-gray-500">{fmtDate(o.createdAt)}</Td><Td>{o._count.items}</Td>
              <Td>{PAYMENT_METHOD_LABEL[o.paymentMethod]}<br /><Badge tone={statusTone(o.paymentStatus)}>{STATUS_LABEL(o.paymentStatus)}</Badge></Td>
              <Td><Badge tone={statusTone(o.status)}>{STATUS_LABEL(o.status)}</Badge></Td>
              <Td className="text-right font-semibold">{formatPrice(o.total)}</Td>
            </tr>
          ))}</tbody>
        </TableWrap>
      )}
      <Pager base="/admin/orders" page={page} pages={Math.ceil(total / PER)} params={{ q: sp.q, status: sp.status, payment: sp.payment }} />
    </>
  );
}
