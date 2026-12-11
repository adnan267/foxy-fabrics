import { Check } from "lucide-react";
import { STATUS_LABEL } from "@/lib/constants";

const FLOW = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

export function OrderStatusTimeline({ status }: { status: string }) {
  if (status === "CANCELLED" || status === "RETURNED") return <p className="inline-block rounded-full bg-red-50 px-4 py-1.5 text-sm font-semibold text-red-800">Order {STATUS_LABEL(status)}</p>;
  const idx = FLOW.indexOf(status);
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Order progress">
      {FLOW.map((s, i) => (
        <li key={s} className="flex flex-col items-center text-center">
          <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${i <= idx ? "bg-burgundy text-white" : "bg-gray-200 text-gray-500"}`}>{i < idx ? <Check size={16} /> : i + 1}</span>
          <span className={`mt-1 text-[11px] leading-tight sm:text-xs ${i === idx ? "font-bold" : "text-muted"}`}>{STATUS_LABEL(s)}</span>
        </li>
      ))}
    </ol>
  );
}
