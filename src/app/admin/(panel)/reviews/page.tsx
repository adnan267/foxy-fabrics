import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { STATUS_LABEL } from "@/lib/constants";
import { Badge, Empty, PageHeader, Pager, fmtDate, statusTone, Card } from "@/components/admin/ui";
import { ConfirmButton, QuickButton } from "@/components/admin/form";
import { Stars } from "@/components/store/stars";
import { setReviewStatusAction } from "@/actions/admin/review";
import { deleteResourceAction } from "@/actions/admin/resource";

export const dynamic = "force-dynamic";
const PER = 20;

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  await requireAdmin("reviews");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const status = ["PENDING", "APPROVED", "REJECTED"].includes(sp.status ?? "") ? (sp.status as "PENDING") : undefined;
  const where = status ? { status } : {};
  const [total, rows, pending] = await Promise.all([
    db.review.count({ where }),
    db.review.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER, include: { product: { select: { name: true } } } }),
    db.review.count({ where: { status: "PENDING" } }),
  ]);
  const tabs = [["", "All"], ["PENDING", `Pending (${pending})`], ["APPROVED", "Approved"], ["REJECTED", "Rejected"]];
  return (
    <>
      <PageHeader title="Reviews" subtitle="Only approved reviews are shown publicly." />
      <div className="mb-4 flex flex-wrap gap-2">{tabs.map(([v, l]) => <Link key={v} href={v ? `/admin/reviews?status=${v}` : "/admin/reviews"} className={`rounded-full border px-4 py-1.5 text-sm ${(sp.status ?? "") === v ? "border-burgundy bg-burgundy text-white" : "border-gray-300 bg-white"}`}>{l}</Link>)}</div>
      {rows.length === 0 ? <Empty>No reviews here yet.</Empty> : (
        <div className="space-y-3">{rows.map((r) => (
          <Card key={r.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2"><Stars value={r.rating} /><b>{r.customerName}</b><Badge tone={statusTone(r.status)}>{STATUS_LABEL(r.status)}</Badge>{r.verifiedPurchase && <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><BadgeCheck size={14} /> Verified purchase</span>}</div>
                <p className="mt-1 text-xs text-gray-500">on <b>{r.product.name}</b> · {fmtDate(r.createdAt)}{r.customerEmail && ` · ${r.customerEmail}`}</p>
                {r.title && <p className="mt-2 font-semibold">{r.title}</p>}
                <p className="mt-1 max-w-3xl text-sm">{r.body}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {r.status !== "APPROVED" && <QuickButton label="Approve" action={setReviewStatusAction.bind(null, r.id, "APPROVED")} className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700" />}
                {r.status !== "REJECTED" && <QuickButton label="Reject" action={setReviewStatusAction.bind(null, r.id, "REJECTED")} />}
                <Link href={`/admin/reviews/${r.id}`} className="text-sm font-semibold text-burgundy hover:underline">Edit</Link>
                <ConfirmButton action={deleteResourceAction.bind(null, "reviews", r.id)} />
              </div>
            </div>
          </Card>
        ))}</div>
      )}
      <Pager base="/admin/reviews" page={page} pages={Math.ceil(total / PER)} params={{ status: sp.status }} />
    </>
  );
}
