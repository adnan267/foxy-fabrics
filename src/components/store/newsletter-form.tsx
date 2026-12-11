"use client";
import { useState, useTransition } from "react";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { subscribeAction } from "@/actions/newsletter";

export function NewsletterForm({ buttonText = "Subscribe" }: { buttonText?: string }) {
  const [email, setEmail] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="flex w-full max-w-xl overflow-hidden rounded-lg bg-white shadow"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await subscribeAction({ email });
          if (r.ok) { toast.success(r.message); setEmail(""); } else toast.error(r.message ?? "Could not subscribe");
        });
      }}
    >
      <label htmlFor="nl" className="sr-only">Email address</label>
      <div className="flex flex-1 items-center gap-2 px-3"><Mail size={18} className="text-muted" />
        <input id="nl" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email address" className="h-12 w-full bg-transparent text-sm text-charcoal outline-none" />
      </div>
      <button disabled={pending} className="bg-burgundy px-6 text-sm font-semibold text-white hover:bg-burgundy-deep disabled:opacity-60">{pending ? "…" : buttonText}</button>
    </form>
  );
}
