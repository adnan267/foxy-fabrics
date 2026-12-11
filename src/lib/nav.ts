import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";

export type NavItem = { id: string; label: string; href: string; newTab: boolean; children: { id: string; label: string; href: string }[] };

export const getMenus = cache(async () => {
  const rows = await db.navigationMenu.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { category: { include: { children: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } } } },
  });
  const hrefOf = (m: (typeof rows)[number]) => (m.category ? `/category/${m.category.slug}` : m.url || "#");
  const build = (loc: string): NavItem[] =>
    rows
      .filter((m) => m.location === loc && !m.parentId)
      .map((m) => {
        const manual = rows.filter((c) => c.parentId === m.id).map((c) => ({ id: c.id, label: c.label, href: hrefOf(c) }));
        const subcats = (m.category?.children ?? []).map((c) => ({ id: c.id, label: c.name, href: `/category/${c.slug}` }));
        return { id: m.id, label: m.label, href: hrefOf(m), newTab: m.openInNewTab, children: [...manual, ...subcats] };
      });
  return { header: build("HEADER"), footerQuick: build("FOOTER_QUICK"), footerSupport: build("FOOTER_SUPPORT"), footerLegal: build("FOOTER_LEGAL") };
});
