"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

export type NavGroup = { title: string; items: { href: string; label: string }[] };

export function AdminNav({ groups, userName, logout }: { groups: NavGroup[]; userName: string; logout: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(`${href}/`));
  const nav = (
    <nav aria-label="Admin" className="flex-1 space-y-5 overflow-y-auto p-3">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-gray-400">{g.title}</p>
          {g.items.map((it) => (
            <Link key={it.href} href={it.href} onClick={() => setOpen(false)} aria-current={active(it.href) ? "page" : undefined}
              className={`block rounded-md px-3 py-2 text-sm ${active(it.href) ? "bg-burgundy font-semibold text-white" : "text-gray-700 hover:bg-gray-100"}`}>{it.label}</Link>
          ))}
        </div>
      ))}
    </nav>
  );
  const footer = (
    <div className="space-y-2 border-t border-gray-200 p-3 text-sm">
      <p className="truncate text-gray-500">Signed in as <b className="text-gray-800">{userName}</b></p>
      <div className="flex items-center justify-between"><Link href="/" target="_blank" className="text-burgundy hover:underline">View store ↗</Link>{logout}</div>
    </div>
  );
  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 lg:hidden">
        <span className="font-heading text-xl font-bold text-burgundy">Foxy Admin</span>
        <button aria-label="Open menu" onClick={() => setOpen(true)} className="flex h-10 w-10 items-center justify-center"><Menu /></button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col bg-white">
            <div className="flex items-center justify-between border-b border-gray-200 p-3"><span className="font-heading text-xl font-bold text-burgundy">Foxy Admin</span><button aria-label="Close menu" onClick={() => setOpen(false)} className="flex h-10 w-10 items-center justify-center"><X /></button></div>
            {nav}{footer}
          </div>
        </div>
      )}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-gray-200 bg-white lg:flex">
        <div className="border-b border-gray-200 p-4"><span className="font-heading text-2xl font-bold text-burgundy">Foxy Admin</span></div>
        {nav}{footer}
      </aside>
    </>
  );
}
