import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatPrice, toNum } from "@/lib/money";
import { STATUS_LABEL } from "@/lib/constants";
import { Badge, Card, Empty, PageHeader, TableWrap, Td, Th, fmtDate, statusTone } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  await requireAdmin("dashboard");
  const denied = (await searchParams).denied;
  const valid = { status: { notIn: ["CANCELLED", "RETURNED"] as ("CANCELLED" | "RETURNED")[] } };
  const since = new Date(Date.now() - 29 * 86400000);
  since.setHours(0, 0, 0, 0);
  const [sales, orderCount, pending, productCount, customerCount, recent, last30, top] = await Promise.all([
    db.order.aggregate({ where: valid, _sum: { total: true } }),
    db.order.count(),
    db.order.count({ where: { status: "PENDING" } }),
    db.product.count(),
    db.user.count({ where: { type: "CUSTOMER" } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    db.order.findMany({ where: { ...valid, createdAt: { gte: since } }, select: { createdAt: true, total: true } }),
    db.orderItem.groupBy({ by: ["productId"], where: { productId: { not: null }, order: valid }, _sum: { quantity: true, lineTotal: true }, orderBy: { _sum: { quantity: "desc" } }, take: 5 }),
  ]);
  const topProducts = await db.product.findMany({ where: { id: { in: top.map((t) => t.productId!).filter(Boolean) } }, select: { id: true, name: true } });

  // daily revenue (Pakistan calendar days)
  const dayKey = (d: Date) => new Date(d.getTime() + 5 * 3600000).toISOString().slice(0, 10);
  const days: { key: string; label: string; total: number }[] = [];
  for (let i = 29; i >= 0; i--) { const d = new Date(Date.now() - i * 86400000); days.push({ key: dayKey(d), label: dayKey(d).slice(5), total: 0 }); }
  for (const o of last30) { const k = dayKey(o.createdAt); const d = days.find((x) => x.key === k); if (d) d.total += toNum(o.total); }
  const max = Math.max(1, ...days.map((d) => d.total));
  const revenue30 = days.reduce((s, d) => s + d.total, 0);

  const stats = [
    { label: "Total sales", value: formatPrice(sales._sum.total), sub: "excl. cancelled/returned" },
    { label: "Total orders", value: orderCount.toLocaleString(), href: "/admin/orders" },
    { label: "Pending orders", value: pending.toLocaleString(), href: "/admin/orders?status=PENDING", warn: pending > 0 },
    { label: "Total products", value: productCount.toLocaleString(), href: "/admin/products" },
    { label: "Total customers", value: customerCount.toLocaleString(), href: "/admin/customers" },
  ];

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Live numbers from your store database." />
      {denied && <p role="alert" className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">You don&apos;t have permission to open that section.</p>}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {stats.map((s) => (
          <Card key={s.label} className={s.warn ? "border-amber-300" : ""}>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{s.label}</p>
            <p className="mt-2 text-2xl font-bold">{s.href ? <Link href={s.href} className="hover:text-burgundy">{s.value}</Link> : s.value}</p>
            {s.sub && <p className="mt-0.5 text-xs text-gray-400">{s.sub}</p>}
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-3 flex items-baseline justify-between"><h2 className="text-base font-bold">Revenue, last 30 days</h2><span className="text-sm text-gray-500">{formatPrice(revenue30)}</span></div>
          {revenue30 === 0 ? <Empty>No revenue in the last 30 days yet.</Empty> : (
            <div className="flex h-48 items-end gap-1" role="img" aria-label={`Daily revenue for the last 30 days, total ${formatPrice(revenue30)}`}>
              {days.map((d) => (
                <div key={d.key} className="group relative flex h-full flex-1 items-end">
                  <div className="w-full rounded-t bg-burgundy/80 hover:bg-burgundy" style={{ height: `${Math.max(2, (d.total / max) * 100)}%` }} />
                  <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-gray-900 px-2 py-1 text-[11px] text-white group-hover:block">{d.label}: {formatPrice(d.total)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card>
          <h2 className="mb-3 text-base font-bold">Best selling products</h2>
          {top.length === 0 ? <p className="text-sm text-gray-500">No sales yet.</p> : (
            <ol className="space-y-3">{top.map((t, i) => (
              <li key={t.productId} className="flex items-center gap-3 text-sm"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-burgundy/10 text-xs font-bold text-burgundy">{i + 1}</span>
                <span className="flex-1 truncate">{topProducts.find((p) => p.id === t.productId)?.name ?? "Deleted product"}</span><b>{t._sum.quantity} sold</b></li>
            ))}</ol>
          )}
        </Card>
      </div>

      <h2 className="mb-3 mt-8 text-base font-bold">Recent orders</h2>
      {recent.length === 0 ? <Empty>No orders yet. They will appear here as customers check out.</Empty> : (
        <TableWrap>
          <thead className="bg-gray-50"><tr><Th>Order</Th><Th>Customer</Th><Th>Date</Th><Th>Status</Th><Th>Payment</Th><Th className="text-right">Total</Th></tr></thead>
          <tbody className="divide-y divide-gray-100">{recent.map((o) => (
            <tr key={o.id} className="hover:bg-gray-50">
              <Td><Link href={`/admin/orders/${o.id}`} className="font-mono font-semibold text-burgundy hover:underline">{o.orderNumber}</Link></Td>
              <Td>{o.customerName}</Td><Td className="whitespace-nowrap text-gray-500">{fmtDate(o.createdAt)}</Td>
              <Td><Badge tone={statusTone(o.status)}>{STATUS_LABEL(o.status)}</Badge></Td>
              <Td><Badge tone={statusTone(o.paymentStatus)}>{STATUS_LABEL(o.paymentStatus)}</Badge></Td>
              <Td className="text-right font-semibold">{formatPrice(o.total)}</Td>
            </tr>
          ))}</tbody>
        </TableWrap>
      )}
    </>
  );
}
