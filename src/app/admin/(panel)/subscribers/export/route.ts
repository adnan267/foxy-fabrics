import { assertAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  try { await assertAdmin("newsletter"); } catch { return new Response("Forbidden", { status: 403 }); }
  const rows = await db.newsletterSubscriber.findMany({ where: { isActive: true }, orderBy: { subscribedAt: "desc" } });
  const csv = ["email,subscribed_at", ...rows.map((r) => `"${r.email.replace(/"/g, '""')}",${r.subscribedAt.toISOString()}`)].join("\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="subscribers.csv"', "Cache-Control": "no-store" } });
}
