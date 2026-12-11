import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { STATUS_LABEL } from "@/lib/constants";
import { formatPrice } from "@/lib/money";
import { buildMetadata } from "@/lib/seo";
import { LogoutButton } from "@/components/store/auth-forms";

export const dynamic = "force-dynamic";
export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "My Account", path: "/account", noindex: true });

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.type === "STAFF") redirect("/admin");
  const orders = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 30 });
  return (
    <div className="container-page max-w-3xl py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-4xl font-bold">My Account</h1><p className="text-muted">{user.name} · {user.email}</p></div>
        <LogoutButton />
      </div>
      <h2 className="mb-3 mt-8 text-2xl font-bold">My orders</h2>
      {orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center"><p className="font-semibold">No orders yet</p><Link href="/shop" className="btn-primary mt-4">Start shopping</Link></div>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {orders.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
              <div><Link href={`/order/${o.orderNumber}`} className="font-mono font-bold text-burgundy hover:underline">{o.orderNumber}</Link><p className="text-muted">{o.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p></div>
              <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold">{STATUS_LABEL(o.status)}</span>
              <b>{formatPrice(o.total)}</b>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
