import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { PAYMENT_METHOD_LABEL, STATUS_LABEL } from "@/lib/constants";
import { formatPrice, toNum } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { buildMetadata } from "@/lib/seo";
import { OrderStatusTimeline } from "@/components/store/order-status";

export const dynamic = "force-dynamic";
export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "Order confirmation", path: "/order", noindex: true });

export default async function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const [order, user, jar, settings] = await Promise.all([
    db.order.findUnique({ where: { orderNumber: number }, include: { items: true, payments: { orderBy: { createdAt: "desc" }, take: 1 } } }),
    getCurrentUser(), cookies(), getSettings(),
  ]);
  if (!order) notFound();
  const allowed = jar.get("ff_last_order")?.value === order.orderNumber || (user && order.userId === user.id);
  if (!allowed) redirect(`/track-order?ref=${encodeURIComponent(order.orderNumber)}`);

  const pm = order.paymentMethod;
  const cfg = { COD: settings.payment.cod, BANK_TRANSFER: settings.payment.bankTransfer, JAZZCASH: settings.payment.jazzcash, EASYPAISA: settings.payment.easypaisa }[pm];
  const wa = settings.whatsapp.number.replace(/\D/g, "");
  const waText = `Hello ${settings.store.name}, I placed order ${order.orderNumber} (total ${formatPrice(order.total)}). Please confirm my order.`;

  return (
    <div className="container-page max-w-3xl py-10">
      <div className="text-center">
        <CheckCircle2 className="mx-auto text-emerald-600" size={56} />
        <h1 className="mt-3 text-4xl font-bold">Thank you, {order.customerName.split(" ")[0]}!</h1>
        <p className="mt-1 text-muted">Your order has been received.</p>
        <p className="mt-4 inline-block rounded-lg bg-cream px-5 py-3">Tracking reference: <b className="font-mono text-lg text-burgundy">{order.orderNumber}</b></p>
      </div>
      <div className="mt-8"><OrderStatusTimeline status={order.status} /></div>

      {pm !== "COD" && (
        <div className="mt-8 rounded-xl border border-gold bg-gold/10 p-5 text-sm">
          <h2 className="text-xl font-bold">Complete your {PAYMENT_METHOD_LABEL[pm]} payment</h2>
          {cfg.instructions && <p className="mt-1">{cfg.instructions}</p>}
          <dl className="mt-2 space-y-1">
            {cfg.bankName && <div><b>Bank:</b> {cfg.bankName}</div>}
            {cfg.accountTitle && <div><b>Account title:</b> {cfg.accountTitle}</div>}
            {cfg.accountNumber && <div><b>Account / mobile number:</b> {cfg.accountNumber}</div>}
            {cfg.iban && <div><b>IBAN:</b> {cfg.iban}</div>}
            <div><b>Amount:</b> {formatPrice(order.total)}</div>
          </dl>
          <p className="mt-2 text-muted">Payment status: <b>{STATUS_LABEL(order.paymentStatus)}</b>. We confirm your order after verifying the payment.</p>
        </div>
      )}

      <section className="mt-8 rounded-xl border border-line p-5">
        <h2 className="mb-3 text-xl font-bold">Order details</h2>
        <ul className="divide-y divide-line">
          {order.items.map((i) => (
            <li key={i.id} className="flex items-center gap-3 py-3 text-sm">
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-cream">{i.imageUrl && <Image src={i.imageUrl} alt="" fill sizes="56px" className="object-cover" />}</span>
              <span className="flex-1"><b>{i.name}</b>{i.variantLabel && <span className="block text-xs text-muted">{i.variantLabel}</span>}<span className="text-xs text-muted">Qty {i.quantity}</span></span>
              <b>{formatPrice(i.lineTotal)}</b>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
          {toNum(order.discountTotal) > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>-{formatPrice(order.discountTotal)}</dd></div>}
          <div className="flex justify-between"><dt>Shipping</dt><dd>{toNum(order.shippingFee) === 0 ? "Free" : formatPrice(order.shippingFee)}</dd></div>
          <div className="flex justify-between text-lg font-bold"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
        </dl>
        <div className="mt-4 grid gap-4 border-t border-line pt-4 text-sm sm:grid-cols-2">
          <div><h3 className="font-bold">Delivery address</h3><p className="text-muted">{order.customerName}<br />{order.addressLine1}{order.addressLine2 ? `, ${order.addressLine2}` : ""}<br />{order.city}, {order.province}<br />{order.phone}</p></div>
          <div><h3 className="font-bold">Payment</h3><p className="text-muted">{PAYMENT_METHOD_LABEL[pm]}<br />Status: {STATUS_LABEL(order.paymentStatus)}</p></div>
        </div>
      </section>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {wa && <a href={`https://wa.me/${wa}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noopener noreferrer" className="btn-primary !bg-[#25D366] hover:!bg-[#1da851]"><MessageCircle size={18} /> Confirm on WhatsApp</a>}
        <Link href={`/track-order?ref=${order.orderNumber}`} className="btn-outline">Track order</Link>
        <Link href="/shop" className="btn-outline">Continue shopping</Link>
      </div>
    </div>
  );
}
