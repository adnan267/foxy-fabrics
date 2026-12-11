import Link from "next/link";

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div><h1 className="font-sans text-2xl font-bold text-gray-900">{title}</h1>{subtitle && <p className="mt-1 max-w-2xl text-sm text-gray-500">{subtitle}</p>}</div>
      {action}
    </div>
  );
}
export const Card = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <div className={`rounded-xl border border-gray-200 bg-white p-5 shadow-sm ${className}`}>{children}</div>;

const TONES: Record<string, string> = {
  green: "bg-emerald-50 text-emerald-700", red: "bg-red-50 text-red-700", amber: "bg-amber-50 text-amber-800", blue: "bg-blue-50 text-blue-700", gray: "bg-gray-100 text-gray-700", purple: "bg-purple-50 text-purple-700",
};
export const Badge = ({ tone = "gray", children }: { tone?: keyof typeof TONES; children: React.ReactNode }) => <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}>{children}</span>;

export const statusTone = (s: string) =>
  ({ PENDING: "amber", CONFIRMED: "blue", PROCESSING: "purple", SHIPPED: "blue", DELIVERED: "green", CANCELLED: "red", RETURNED: "red", PAID: "green", UNPAID: "gray", PENDING_VERIFICATION: "amber", FAILED: "red", REFUNDED: "purple", APPROVED: "green", REJECTED: "red" }[s] ?? "gray") as keyof typeof TONES;

export function Pager({ base, page, pages, params = {} }: { base: string; page: number; pages: number; params?: Record<string, string | undefined> }) {
  if (pages <= 1) return null;
  const href = (p: number) => { const sp = new URLSearchParams(); for (const [k, v] of Object.entries({ ...params, page: String(p) })) if (v) sp.set(k, v); return `${base}?${sp}`; };
  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      <span className="text-gray-500">Page {page} of {pages}</span>
      <div className="flex gap-2">
        {page > 1 && <Link href={href(page - 1)} className="rounded-md border border-gray-300 px-3 py-1.5 hover:bg-gray-50">← Previous</Link>}
        {page < pages && <Link href={href(page + 1)} className="rounded-md border border-gray-300 px-3 py-1.5 hover:bg-gray-50">Next →</Link>}
      </div>
    </div>
  );
}

export const Th = ({ children, className = "" }: { children?: React.ReactNode; className?: string }) => <th className={`whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 ${className}`}>{children}</th>;
export const Td = ({ children, className = "" }: { children?: React.ReactNode; className?: string }) => <td className={`px-4 py-3 align-middle ${className}`}>{children}</td>;
export const TableWrap = ({ children }: { children: React.ReactNode }) => <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm"><table className="min-w-full divide-y divide-gray-200 text-sm">{children}</table></div>;
export const Empty = ({ children }: { children: React.ReactNode }) => <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">{children}</div>;
export const fmtDate = (d: Date | string) => new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });
