import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { ORDER_STATUSES, PAYMENT_METHOD_LABEL, PAYMENT_STATUSES, STATUS_LABEL } from "@/lib/constants";
import { formatPrice, toNum } from "@/lib/money";
import { Badge, Card, PageHeader, fmtDate, statusTone } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/form";
import { updateOrderAction } from "@/actions/admin/order";

export const dynamic = "force-dynamic";

function waNumber(phone: string) {
  const d = phone.replace(/\D/g, "");
  return d.startsWith("92") ? d : d.startsWith("0") ? `92${d.slice(1)}` : d;
}

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("orders");
  const { id } = await params;
  const o = await db.order.findUnique({ where: { id }, include: { items: true, payments: { orderBy: { createdAt: "desc" } } } });
  if (!o) notFound();
  const pay = o.payments[0];
  const msg = `Hello ${o.customerName}, this is Foxy Fabrics. Your order ${o.orderNumber} is now ${STATUS_LABEL(o.status)}. Total: ${formatPrice(o.total)}.${o.trackingNumber ? ` Tracking: ${o.trackingCourier ?? ""} ${o.trackingNumber}.` : ""} Thank you!`;
  return (
    <>
      <PageHeader title={`Order ${o.orderNumber}`} subtitle={`Placed ${fmtDate(o.createdAt)}`} action={<Link href="/admin/orders" className="btn-outline">← All orders</Link>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h2 className="mb-3 text-base font-bold">Items</h2>
            <ul className="divide-y divide-gray-100">{o.items.map((i) => (
              <li key={i.id} className="flex items-center gap-3 py-3 text-sm">
                <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded bg-gray-100">{i.imageUrl && <Image src={i.imageUrl} alt="" fill sizes="56px" className="object-cover" />}</span>
                <span className="flex-1"><b>{i.name}</b>{i.variantLabel && <span className="block text-xs text-gray-500">{i.variantLabel}</span>}{i.sku && <span className="text-xs text-gray-400">SKU {i.sku}</span>}</span>
                <span className="text-gray-500">{formatPrice(i.unitPrice)} × {i.quantity}</span><b className="w-24 text-right">{formatPrice(i.lineTotal)}</b>
              </li>
            ))}</ul>
            <dl className="mt-3 space-y-1 border-t border-gray-100 pt-3 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(o.subtotal)}</dd></div>
              {toNum(o.discountTotal) > 0 && <div className="flex justify-between"><dt>Discount {o.couponCode && `(${o.couponCode})`}</dt><dd>-{formatPrice(o.discountTotal)}</dd></div>}
              <div className="flex justify-between"><dt>Shipping</dt><dd>{formatPrice(o.shippingFee)}</dd></div>
              <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{formatPrice(o.total)}</dd></div>
            </dl>
          </Card>
          <Card>
            <h2 className="mb-3 text-base font-bold">Update order</h2>
            <ActionForm action={updateOrderAction.bind(null, o.id)} stay submitLabel="Update order">
              <div className="grid gap-4 md:grid-cols-2">
                <div><label className="label" htmlFor="status">Order status</label><select id="status" name="status" defaultValue={o.status} className="input">{ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL(s)}</option>)}</select></div>
                <div><label className="label" htmlFor="paymentStatus">Payment status</label><select id="paymentStatus" name="paymentStatus" defaultValue={o.paymentStatus} className="input">{PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL(s)}</option>)}</select></div>
                <div><label className="label" htmlFor="trackingCourier">Courier</label><input id="trackingCourier" name="trackingCourier" defaultValue={o.trackingCourier ?? ""} className="input" placeholder="e.g. TCS, Leopards" /></div>
                <div><label className="label" htmlFor="trackingNumber">Consignment / tracking no.</label><input id="trackingNumber" name="trackingNumber" defaultValue={o.trackingNumber ?? ""} className="input" /></div>
                <div className="md:col-span-2"><label className="label" htmlFor="adminNotes">Internal notes (not shown to customer)</label><textarea id="adminNotes" name="adminNotes" defaultValue={o.adminNotes ?? ""} className="input" /></div>
              </div>
              <p className="text-xs text-gray-500">Cancelling or returning an order automatically puts the stock back.</p>
            </ActionForm>
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <div className="flex items-center justify-between"><h2 className="text-base font-bold">Status</h2><Badge tone={statusTone(o.status)}>{STATUS_LABEL(o.status)}</Badge></div>
            <p className="mt-3 text-sm"><b>{PAYMENT_METHOD_LABEL[o.paymentMethod]}</b> <Badge tone={statusTone(o.paymentStatus)}>{STATUS_LABEL(o.paymentStatus)}</Badge></p>
            {pay?.reference && <p className="mt-2 break-all rounded bg-amber-50 p-2 text-sm">Customer payment reference: <b>{pay.reference}</b></p>}
          </Card>
          <Card className="text-sm">
            <h2 className="mb-2 text-base font-bold">Customer</h2>
            <p className="font-semibold">{o.customerName}</p><p>{o.email}</p><p>{o.phone}</p>
            <a href={`https://wa.me/${waNumber(o.phone)}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-md bg-[#25D366] px-3 py-2 text-xs font-semibold text-white"><MessageCircle size={14} /> Message on WhatsApp{o.whatsappOptIn ? " (opted in)" : ""}</a>
            <h3 className="mb-1 mt-4 font-bold">Delivery address</h3>
            <p>{o.addressLine1}{o.addressLine2 ? `, ${o.addressLine2}` : ""}<br />{o.city}, {o.province}{o.postalCode ? ` ${o.postalCode}` : ""}</p>
            {o.notes && <><h3 className="mb-1 mt-4 font-bold">Customer note</h3><p className="text-gray-600">{o.notes}</p></>}
          </Card>
        </div>
      </div>
    </>
  );
}
