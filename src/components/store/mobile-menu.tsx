"use client";
import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Menu, X } from "lucide-react";
import type { NavItem } from "@/lib/nav";

export function MobileMenu({ items, logo }: { items: NavItem[]; logo: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)} className="flex h-11 w-11 items-center justify-center lg:hidden"><Menu /></button>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[84%] max-w-sm flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-line p-4">{logo}<button aria-label="Close menu" onClick={() => setOpen(false)} className="flex h-11 w-11 items-center justify-center"><X /></button></div>
            <nav className="flex-1 overflow-y-auto p-2">
              {items.map((it) =>
                it.children.length ? (
                  <details key={it.id} className="group border-b border-line/60">
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-3 font-medium">{it.label}<ChevronDown size={18} className="transition group-open:rotate-180" /></summary>
                    <div className="pb-2 pl-6">
                      <Link href={it.href} onClick={() => setOpen(false)} className="block py-2 text-sm font-semibold text-burgundy">All {it.label}</Link>
                      {it.children.map((c) => <Link key={c.id} href={c.href} onClick={() => setOpen(false)} className="block py-2 text-sm">{c.label}</Link>)}
                    </div>
                  </details>
                ) : (
                  <Link key={it.id} href={it.href} onClick={() => setOpen(false)} className="flex min-h-12 items-center border-b border-line/60 px-3 font-medium">{it.label}</Link>
                ),
              )}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
