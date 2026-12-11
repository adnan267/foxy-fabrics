import type { Metadata } from "next";
import { db } from "@/lib/db";
import { PAYMENT_METHOD_LABEL, STATUS_LABEL } from "@/lib/constants";
import { formatPrice } from "@/lib/money";
import { buildMetadata } from "@/lib/seo";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { OrderStatusTimeline } from "@/components/store/order-status";

export const dynamic = "force-dynamic";
export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "Track Your Order", path: "/track-order", noindex: true });

const digits = (s: string) => s.replace(/\D/g, "");

export default async function TrackOrderPage({ searchParams }: { searchParams: Promise<{ ref?: string; contact?: string }> }) {
  const sp = await searchParams;
  const ref = sp.ref?.trim().toUpperCase().slice(0, 30) ?? "";
  const contact = sp.contact?.trim().toLowerCase().slice(0, 100) ?? "";
  let order = null;
  let message: string | null = null;
  if (ref && contact) {
    if (!(await rateLimit(`track:${await clientIp()}`, 15, 600))) message = "Too many lookups. Please wait a few minutes and try again.";
    else {
      const o = await db.order.findUnique({ where: { orderNumber: ref }, include: { items: true } });
      const match = o && (o.email.toLowerCase() === contact || (digits(contact).length >= 7 && digits(o.phone).endsWith(digits(contact).slice(-10))));
      if (match) order = o; else message = "We couldn't find an order with those details. Check the reference and your email or phone number.";
    }
  }
  return (
    <div className="container-page max-w-2xl py-10">
      <h1 className="text-4xl font-bold">Track Your Order</h1>
      <p className="mt-1 text-muted">Enter your tracking reference and the email or phone number used for the order.</p>
      <form className="mt-6 grid gap-3 rounded-xl bg-cream p-5 sm:grid-cols-2">
        <div><label className="label" htmlFor="t-ref">Tracking reference</label><input id="t-ref" name="ref" defaultValue={ref} placeholder="FF-260101-ABCDE" className="input" required /></div>
        <div><label className="label" htmlFor="t-contact">Email or phone</label><input id="t-contact" name="contact" defaultValue={contact} className="input" required /></div>
        <button className="btn-primary sm:col-span-2">Track order</button>
      </form>
      {message && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{message}</p>}
      {order && (
        <section className="mt-8 space-y-5 rounded-xl border border-line p-5">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-2xl font-bold">Order {order.orderNumber}</h2><span className="rounded-full bg-burgundy px-3 py-1 text-xs font-bold text-white">{STATUS_LABEL(order.status)}</span></div>
          <OrderStatusTimeline status={order.status} />
          {order.trackingNumber && <p className="rounded-lg bg-cream p-3 text-sm">Courier: <b>{order.trackingCourier || "—"}</b> · Consignment no: <b>{order.trackingNumber}</b></p>}
          <ul className="divide-y divide-line text-sm">{order.items.map((i) => <li key={i.id} className="flex justify-between py-2"><span>{i.name}{i.variantLabel ? ` (${i.variantLabel})` : ""} × {i.quantity}</span><b>{formatPrice(i.lineTotal)}</b></li>)}</ul>
          <div className="flex justify-between border-t border-line pt-3 font-bold"><span>Total ({PAYMENT_METHOD_LABEL[order.paymentMethod]})</span><span>{formatPrice(order.total)}</span></div>
          <p className="text-sm text-muted">Payment: {STATUS_LABEL(order.paymentStatus)} · Delivering to {order.city}</p>
        </section>
      )}
    </div>
  );
}
